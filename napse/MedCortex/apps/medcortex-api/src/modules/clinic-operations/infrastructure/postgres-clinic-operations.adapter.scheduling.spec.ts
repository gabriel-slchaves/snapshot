import { describe, expect, it, vi } from "vitest";
import type {
  AtomicSchedulingCommand,
  AvailabilityQuery,
  SchedulingCommandContext,
  SchedulingCommandEnvelope,
} from "../application/scheduling.port.js";
import { PostgresClinicOperationsAdapter } from "./postgres-clinic-operations.adapter.js";

const CLINIC_ID = "clinic-a";
const IDEMPOTENCY_KEY = "command-key";
const REQUEST_HASH = "a".repeat(64);
const STARTS_AT = new Date("2026-08-07T13:00:00.000Z");
const ENDS_AT = new Date("2026-08-07T13:30:00.000Z");

const clinicRow = {
  timezone: "America/Sao_Paulo",
  operation_hours: {
    fri: { enabled: true, start: "08:00", end: "18:00" },
  },
  desired_plan: "essencial",
};

const serviceRow = {
  name: "Consulta",
  duration_minutes: 30,
  mode: "in_person",
};

const professionalRow = {
  id: "professional-a",
  role: "owner",
  user_status: "active",
  deleted: false,
};

function transactionalAdapter(query: ReturnType<typeof vi.fn>) {
  const client = { query };
  const db = {
    transaction: vi.fn(
      async (operation: (value: typeof client) => Promise<unknown>) =>
        operation(client)
    ),
  };
  return new PostgresClinicOperationsAdapter(db as never);
}

function context(
  overrides: Partial<SchedulingCommandContext> = {}
): SchedulingCommandContext {
  return {
    clinicId: CLINIC_ID,
    actor: { type: "agent", id: "agent-a" },
    channel: "api",
    idempotencyKey: IDEMPOTENCY_KEY,
    ...overrides,
  };
}

function scheduleEnvelope(): SchedulingCommandEnvelope {
  return {
    command: "schedule",
    payload: {
      patientId: "patient-a",
      serviceId: "service-a",
      startsAt: STARTS_AT,
      endsAt: ENDS_AT,
      type: "in_person",
      notes: "private scheduling note",
    },
  };
}

function command(
  envelope: SchedulingCommandEnvelope = scheduleEnvelope(),
  payloadHash = REQUEST_HASH,
  commandContext = context()
): AtomicSchedulingCommand {
  return { context: commandContext, envelope, payloadHash };
}

function appointmentRow(
  overrides: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    id: "appointment-a",
    clinic_id: CLINIC_ID,
    patient_id: "patient-a",
    professional_member_id: "professional-a",
    service_id: "service-a",
    starts_at: STARTS_AT,
    ends_at: ENDS_AT,
    status: "scheduled",
    appointment_type: "in_person",
    ...overrides,
  };
}

function persistedCommandRow(overrides: Record<string, unknown> = {}) {
  return {
    command_name: "schedule",
    request_hash: REQUEST_HASH,
    result_appointment_id: "appointment-a",
    snapshot_patient_id: "patient-a",
    snapshot_professional_id: "professional-a",
    snapshot_service_id: "service-a",
    snapshot_starts_at: STARTS_AT,
    snapshot_ends_at: ENDS_AT,
    snapshot_status: "scheduled",
    snapshot_appointment_type: "in_person",
    ...overrides,
  };
}

function availabilityQuery(
  overrides: Partial<AvailabilityQuery> = {}
): AvailabilityQuery {
  return {
    clinicId: CLINIC_ID,
    serviceId: "service-a",
    startsAt: STARTS_AT,
    endsAt: ENDS_AT,
    ...overrides,
  };
}

function sqlAt(query: ReturnType<typeof vi.fn>, index: number) {
  return String(query.mock.calls[index]?.[0] ?? "");
}

describe("PostgresClinicOperationsAdapter scheduling commands", () => {
  it("replays a matching command from a nullable legacy snapshot without mutating", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [
          persistedCommandRow({
            snapshot_patient_id: null,
            snapshot_professional_id: null,
            snapshot_service_id: null,
            snapshot_ends_at: null,
            snapshot_appointment_type: null,
          }),
        ],
      });
    const adapter = transactionalAdapter(query);

    const result = await adapter.executeAtomicCommand(command());

    expect(result.outcome).toBe("replayed");
    if (result.outcome !== "replayed") throw new Error("Expected replay.");
    expect(result.appointment).toMatchObject({
      patientId: null,
      professionalId: null,
      serviceId: null,
      endsAt: null,
      type: null,
    });
    expect(result.appointment.startsAt).toBeInstanceOf(Date);
    expect(query).toHaveBeenCalledTimes(2);
    expect(sqlAt(query, 0)).toContain("pg_advisory_xact_lock");
    expect(sqlAt(query, 1)).toContain("from scheduling_commands");
  });

  it("isolates the command scope and returns a hash conflict without mutation", async () => {
    const scopedContext = context({
      clinicId: "clinic-b",
      actor: { type: "system", id: "system-a" },
      idempotencyKey: "other-key",
    });
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [persistedCommandRow({ request_hash: "b".repeat(64) })],
      });
    const adapter = transactionalAdapter(query);

    const result = await adapter.executeAtomicCommand(
      command(scheduleEnvelope(), REQUEST_HASH, scopedContext)
    );

    expect(result).toEqual({
      outcome: "conflict",
      existingCommand: "schedule",
    });
    expect(result).not.toHaveProperty("request_hash");
    expect(sqlAt(query, 0)).toContain("jsonb_build_array");
    expect(query.mock.calls[0]?.[1]).toEqual([
      "clinic-b",
      "system",
      "system-a",
      "other-key",
    ]);
    expect(query.mock.calls[1]?.[1]).toEqual([
      "clinic-b",
      "system",
      "system-a",
      "other-key",
    ]);
    expect(query).toHaveBeenCalledTimes(2);
  });

  it("schedules once and stores privacy-minimal evidence after the mutation", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [clinicRow] })
      .mockResolvedValueOnce({ rows: [serviceRow] })
      .mockResolvedValueOnce({ rows: [professionalRow] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [appointmentRow()] })
      .mockResolvedValueOnce({ rows: [] });
    const adapter = transactionalAdapter(query);

    await expect(
      adapter.executeAtomicCommand(command())
    ).resolves.toMatchObject({
      outcome: "executed",
      appointment: { id: "appointment-a", status: "scheduled" },
    });

    expect(query).toHaveBeenCalledTimes(10);
    expect(sqlAt(query, 5)).toContain("order by updated_at desc");
    expect(sqlAt(query, 5)).not.toContain("order by created_at desc");
    expect(sqlAt(query, 8)).toContain("insert into appointments");
    expect(sqlAt(query, 9)).toContain("insert into scheduling_commands");
    expect(
      query.mock.calls.filter(call =>
        String(call[0]).includes("insert into appointments")
      )
    ).toHaveLength(1);
    expect(
      query.mock.calls.filter(call =>
        String(call[0]).includes("insert into scheduling_commands")
      )
    ).toHaveLength(1);
    expect(JSON.stringify(query.mock.calls[8]?.[1])).toContain(
      "private scheduling note"
    );
    expect(JSON.stringify(query.mock.calls[9]?.[1])).not.toContain(
      "private scheduling note"
    );
  });

  it("confirms a scheduled appointment and records the completed command", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [appointmentRow()] })
      .mockResolvedValueOnce({
        rows: [appointmentRow({ status: "confirmed" })],
      })
      .mockResolvedValueOnce({ rows: [] });
    const adapter = transactionalAdapter(query);

    const result = await adapter.executeAtomicCommand(
      command({
        command: "confirm",
        payload: { appointmentId: "appointment-a" },
      })
    );

    expect(result).toMatchObject({
      outcome: "executed",
      appointment: { status: "confirmed" },
    });
    expect(sqlAt(query, 3)).toContain("update appointments");
    expect(sqlAt(query, 4)).toContain("insert into scheduling_commands");
  });

  it.each([
    ["confirm", "confirmed"],
    ["cancel", "canceled"],
  ] as const)(
    "treats an already %s appointment as an appointment no-op and still stores first-command evidence",
    async (commandName, status) => {
      const query = vi
        .fn()
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [appointmentRow({ status })] })
        .mockResolvedValueOnce({ rows: [] });
      const adapter = transactionalAdapter(query);
      const envelope: SchedulingCommandEnvelope =
        commandName === "confirm"
          ? {
              command: "confirm",
              payload: { appointmentId: "appointment-a" },
            }
          : {
              command: "cancel",
              payload: { appointmentId: "appointment-a" },
            };

      await expect(
        adapter.executeAtomicCommand(command(envelope))
      ).resolves.toMatchObject({
        outcome: "executed",
        appointment: { status },
      });

      expect(query).toHaveBeenCalledTimes(4);
      expect(sqlAt(query, 3)).toContain("insert into scheduling_commands");
    }
  );

  it.each(["confirm", "cancel"] as const)(
    "rejects %s for a completed appointment without storing evidence",
    async commandName => {
      const query = vi
        .fn()
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [appointmentRow({ status: "completed" })],
        });
      const adapter = transactionalAdapter(query);
      const envelope: SchedulingCommandEnvelope = {
        command: commandName,
        payload: { appointmentId: "appointment-a" },
      };

      await expect(
        adapter.executeAtomicCommand(command(envelope))
      ).rejects.toMatchObject({ statusCode: 422 });

      expect(
        query.mock.calls.some(call =>
          String(call[0]).includes("insert into scheduling_commands")
        )
      ).toBe(false);
    }
  );

  it("resolves and persists a professional when rescheduling a legacy null assignment", async () => {
    const rescheduled = appointmentRow({
      id: "appointment-legacy",
      professional_member_id: "professional-a",
      service_id: null,
      appointment_type: null,
      starts_at: "2026-08-07T14:00:00.000Z",
      ends_at: "2026-08-07T14:30:00.000Z",
    });
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [
          appointmentRow({
            id: "appointment-legacy",
            professional_member_id: null,
            service_id: null,
            appointment_type: null,
          }),
        ],
      })
      .mockResolvedValueOnce({ rows: [clinicRow] })
      .mockResolvedValueOnce({ rows: [professionalRow] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [rescheduled] })
      .mockResolvedValueOnce({ rows: [] });
    const adapter = transactionalAdapter(query);

    const result = await adapter.executeAtomicCommand(
      command({
        command: "reschedule",
        payload: {
          appointmentId: "appointment-legacy",
          startsAt: new Date("2026-08-07T14:00:00.000Z"),
          endsAt: new Date("2026-08-07T14:30:00.000Z"),
        },
      })
    );

    expect(result).toMatchObject({
      outcome: "executed",
      appointment: { professionalId: "professional-a" },
    });
    expect(sqlAt(query, 8)).toContain("update appointments");
    expect(query.mock.calls[8]?.[1]).toContain("professional-a");
    expect(sqlAt(query, 9)).toContain("insert into scheduling_commands");
  });

  it.each([
    [{ command_name: "invalid" }, "invalid command"],
    [{ snapshot_starts_at: "not-a-date" }, "invalid date"],
  ])("fails closed for %s in persisted evidence", async (override, _label) => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [persistedCommandRow(override)] });
    const adapter = transactionalAdapter(query);

    await expect(adapter.executeAtomicCommand(command())).rejects.toMatchObject(
      {
        statusCode: 500,
      }
    );
    expect(query).toHaveBeenCalledTimes(2);
  });
});

describe("PostgresClinicOperationsAdapter availability", () => {
  it("returns the resolved professional without acquiring a write lock", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [clinicRow] })
      .mockResolvedValueOnce({ rows: [serviceRow] })
      .mockResolvedValueOnce({ rows: [professionalRow] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });
    const adapter = transactionalAdapter(query);

    await expect(
      adapter.checkAvailability(availabilityQuery())
    ).resolves.toEqual({
      available: true,
      professionalId: "professional-a",
      reasons: [],
      conflicts: [],
    });
    expect(
      query.mock.calls.some(call =>
        String(call[0]).includes("pg_advisory_xact_lock")
      )
    ).toBe(false);
  });

  it("returns deterministic bounded overlap conflicts as typed dates", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [clinicRow] })
      .mockResolvedValueOnce({ rows: [serviceRow] })
      .mockResolvedValueOnce({ rows: [professionalRow] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [
          { id: "appointment-a", starts_at: STARTS_AT, ends_at: ENDS_AT },
          { id: "appointment-b", starts_at: STARTS_AT, ends_at: ENDS_AT },
        ],
      });
    const adapter = transactionalAdapter(query);

    const result = await adapter.checkAvailability(availabilityQuery());

    expect(result.available).toBe(false);
    expect(result.reasons).toEqual(["overlap"]);
    expect(result.conflicts.map(conflict => conflict.appointmentId)).toEqual([
      "appointment-a",
      "appointment-b",
    ]);
    expect(result.conflicts[0]?.startsAt).toBeInstanceOf(Date);
    expect(sqlAt(query, 4)).toContain("order by appointment.starts_at");
    expect(sqlAt(query, 4)).toContain("limit 10");
  });

  it("maps expected service and professional failures to availability reasons", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [clinicRow] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });
    const adapter = transactionalAdapter(query);

    await expect(
      adapter.checkAvailability(availabilityQuery())
    ).resolves.toMatchObject({
      available: false,
      professionalId: null,
      reasons: ["service_unavailable", "professional_unavailable"],
    });
  });

  it("rethrows unexpected tenant and database failures", async () => {
    const missingClinicQuery = vi.fn().mockResolvedValueOnce({ rows: [] });
    const missingClinicAdapter = transactionalAdapter(missingClinicQuery);

    await expect(
      missingClinicAdapter.checkAvailability(availabilityQuery())
    ).rejects.toMatchObject({ statusCode: 404 });

    const databaseQuery = vi
      .fn()
      .mockResolvedValueOnce({ rows: [clinicRow] })
      .mockRejectedValueOnce(new Error("database unavailable"));
    const databaseAdapter = transactionalAdapter(databaseQuery);

    await expect(
      databaseAdapter.checkAvailability(availabilityQuery())
    ).rejects.toThrow("database unavailable");
  });
});
