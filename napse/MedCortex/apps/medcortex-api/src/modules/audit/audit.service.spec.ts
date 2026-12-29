import type { PoolClient } from "pg";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PostgresDatabase } from "../persistence/postgres/postgres.database.js";
import { AuditService } from "./audit.service.js";
import type { AuditEventInput } from "./audit.types.js";

const BASE_INPUT: AuditEventInput = {
  domain: "auth",
  action: "auth.login",
  outcome: "success",
  actorType: "user",
  actorId: "user-1",
  requestId: "request-1",
};

describe("AuditService", () => {
  let query: ReturnType<typeof vi.fn>;
  let transaction: ReturnType<typeof vi.fn>;
  let service: AuditService;

  beforeEach(() => {
    query = vi.fn();
    const client = { query } as unknown as PoolClient;
    transaction = vi.fn(
      (operation: (transactionClient: PoolClient) => Promise<unknown>) =>
        operation(client)
    );
    service = new AuditService({
      transaction,
    } as unknown as PostgresDatabase);
  });

  it("normalizes fields, sanitizes metadata, and preserves the input", async () => {
    const input: AuditEventInput = {
      ...BASE_INPUT,
      action: "  auth.login  ",
      requestId: "  request-1  ",
      actorId: "  user-1  ",
      clinicId: "11111111-1111-1111-1111-111111111111",
      targetType: "  session  ",
      targetId: "  session-1  ",
      idempotencyKey: "  audit-key-1  ",
      metadata: {
        nested: {
          password: "secret-password",
          email: "user@example.com",
          message: "private-message",
          status: "active",
        },
      },
    };
    const original = structuredClone(input);
    query.mockResolvedValueOnce({
      rows: [
        {
          id: "audit-1",
          sequence: "7",
          event_hash: "hash-1",
          created_at: new Date("2026-07-26T10:00:00.000Z"),
        },
      ],
    });

    const result = await service.record(input);

    expect(result).toEqual({
      id: "audit-1",
      sequence: 7,
      eventHash: "hash-1",
      createdAt: "2026-07-26T10:00:00.000Z",
    });
    expect(input).toEqual(original);
    expect(transaction).toHaveBeenCalledOnce();

    const [sql, rawValues] = query.mock.calls[0] as [string, unknown[]];
    const values = rawValues;
    expect(sql).toContain("insert into audit_log");
    expect(values.slice(0, 10)).toEqual([
      "11111111-1111-1111-1111-111111111111",
      "user-1",
      "user",
      "auth",
      "auth.login",
      "success",
      "session",
      "session-1",
      "request-1",
      "audit-key-1",
    ]);
    expect(JSON.parse(String(values[10]))).toEqual({
      nested: {
        password: "[REDACTED]",
        email: "[REDACTED]",
        message: "[REDACTED]",
        status: "active",
      },
    });
  });

  it("returns the existing row after an idempotency conflict", async () => {
    query.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({
      rows: [
        {
          id: "audit-existing",
          sequence: 9,
          event_hash: "hash-existing",
          created_at: "2026-07-26T11:00:00.000Z",
        },
      ],
    });

    const result = await service.record({
      ...BASE_INPUT,
      idempotencyKey: "same-operation",
    });

    expect(result.id).toBe("audit-existing");
    expect(query).toHaveBeenCalledTimes(2);
    expect(String(query.mock.calls[0][0])).toContain(
      "where idempotency_key is not null"
    );
    expect(String(query.mock.calls[1][0])).toContain(
      "where idempotency_key = $1"
    );
    expect(query.mock.calls[1][1]).toEqual(["same-operation"]);
  });

  it.each([
    {
      name: "domain",
      input: {
        ...BASE_INPUT,
        domain: "invalid" as AuditEventInput["domain"],
      },
    },
    {
      name: "actor type",
      input: {
        ...BASE_INPUT,
        actorType: "invalid" as AuditEventInput["actorType"],
      },
    },
    {
      name: "outcome",
      input: {
        ...BASE_INPUT,
        outcome: "invalid" as AuditEventInput["outcome"],
      },
    },
    {
      name: "uppercase action",
      input: { ...BASE_INPUT, action: "Auth.Login" },
    },
    { name: "trailing dot", input: { ...BASE_INPUT, action: "auth.login." } },
    { name: "blank request", input: { ...BASE_INPUT, requestId: " " } },
    {
      name: "long request",
      input: { ...BASE_INPUT, requestId: "r".repeat(201) },
    },
    {
      name: "clinic UUID",
      input: { ...BASE_INPUT, clinicId: "not-a-uuid" },
    },
    {
      name: "user actor ID",
      input: { ...BASE_INPUT, actorId: undefined },
    },
    {
      name: "provider actor ID",
      input: {
        ...BASE_INPUT,
        actorType: "provider" as const,
        actorId: undefined,
      },
    },
    {
      name: "agent actor ID",
      input: {
        ...BASE_INPUT,
        actorType: "agent" as const,
        actorId: undefined,
      },
    },
    {
      name: "blank target type",
      input: { ...BASE_INPUT, targetType: " " },
    },
    {
      name: "long target ID",
      input: { ...BASE_INPUT, targetId: "t".repeat(201) },
    },
    {
      name: "blank idempotency key",
      input: { ...BASE_INPUT, idempotencyKey: " " },
    },
  ])("rejects invalid $name", async ({ input }) => {
    await expect(service.record(input)).rejects.toThrow(/^Invalid audit /);
    expect(query).not.toHaveBeenCalled();
  });

  it("rejects oversized metadata before querying PostgreSQL", async () => {
    await expect(
      service.record({
        ...BASE_INPUT,
        metadata: { safe: "x".repeat(17_000) },
      })
    ).rejects.toThrow("Audit metadata exceeds the size limit.");
    expect(query).not.toHaveBeenCalled();
  });

  it("propagates database errors unchanged", async () => {
    const databaseError = new Error("database unavailable");
    query.mockRejectedValueOnce(databaseError);

    await expect(service.record(BASE_INPUT)).rejects.toBe(databaseError);
  });

  it("accepts an agent actor with an explicit actor ID", async () => {
    query.mockResolvedValueOnce({
      rows: [
        {
          id: "audit-agent",
          sequence: 12,
          event_hash: "agent-hash",
          created_at: "2026-08-07T13:00:00.000Z",
        },
      ],
    });

    await service.record({
      ...BASE_INPUT,
      domain: "agent",
      action: "agent.tool.schedule_appointment",
      actorType: "agent",
      actorId: "agent-a",
    });

    const values = query.mock.calls[0]?.[1] as unknown[];
    expect(values.slice(1, 5)).toEqual([
      "agent-a",
      "agent",
      "agent",
      "agent.tool.schedule_appointment",
    ]);
  });
});
