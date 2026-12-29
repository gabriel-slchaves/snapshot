import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SchedulingUseCases } from "../../clinic-operations/application/scheduling.use-cases.js";
import {
  AgentToolConfirmationRequiredError,
  type MutationConfirmation,
  type MutationToolName,
} from "./agent-confirmation.js";
import {
  AgentToolContextError,
  AgentToolService,
  AgentToolUnknownError,
  AgentToolValidationError,
} from "./agent-tool.service.js";
import type { AgentTrustedContext } from "./agent-tool.types.js";

const STARTS_AT = "2026-08-07T13:00:00.000Z";
const ENDS_AT = "2026-08-07T13:30:00.000Z";
const CLINIC_ID = "11111111-1111-4111-8111-111111111111";

const trustedContext: AgentTrustedContext = {
  clinicId: CLINIC_ID,
  actorId: "agent-a",
  channel: "whatsapp",
  requestId: "request-a",
  idempotencyKey: "message-a:tool-a",
};

const snapshot = {
  id: "appointment-a",
  clinicId: CLINIC_ID,
  patientId: "patient-a",
  professionalId: "professional-a",
  serviceId: "service-a",
  startsAt: new Date(STARTS_AT),
  endsAt: new Date(ENDS_AT),
  status: "scheduled" as const,
  type: "in_person",
};

function createSchedulingMock() {
  return {
    checkAvailability: vi.fn().mockResolvedValue({
      available: false,
      professionalId: "professional-a",
      reasons: ["overlap"],
      conflicts: [
        {
          appointmentId: "appointment-existing",
          startsAt: new Date(STARTS_AT),
          endsAt: new Date(ENDS_AT),
        },
      ],
    }),
    schedule: vi
      .fn()
      .mockResolvedValue({ outcome: "executed", appointment: snapshot }),
    confirm: vi
      .fn()
      .mockResolvedValue({ outcome: "replayed", appointment: snapshot }),
    reschedule: vi
      .fn()
      .mockResolvedValue({ outcome: "executed", appointment: snapshot }),
    cancel: vi.fn().mockResolvedValue({
      outcome: "executed",
      appointment: { ...snapshot, status: "canceled" },
    }),
  };
}

function createConfirmation(
  service: AgentToolService,
  toolName: MutationToolName,
  rawArguments: Record<string, unknown>
): MutationConfirmation {
  const challenge = service.prepareConfirmation(toolName, rawArguments);
  const now = Date.now();
  return {
    confirmationId: `confirmation-${toolName}`,
    toolName,
    argumentsHash: challenge.argumentsHash,
    confirmedBy: "patient",
    confirmedAt: new Date(now - 60_000).toISOString(),
    expiresAt: new Date(now + 14 * 60_000).toISOString(),
  };
}

function invokeConfirmed(
  service: AgentToolService,
  toolName: MutationToolName,
  rawArguments: Record<string, unknown>,
  context: AgentTrustedContext = trustedContext
) {
  return service.invoke(
    toolName,
    rawArguments,
    context,
    createConfirmation(service, toolName, rawArguments)
  );
}

describe("AgentToolService", () => {
  let scheduling: ReturnType<typeof createSchedulingMock>;
  let audit: { record: ReturnType<typeof vi.fn> };
  let service: AgentToolService;

  beforeEach(() => {
    scheduling = createSchedulingMock();
    audit = {
      record: vi.fn().mockResolvedValue({
        id: "audit-a",
        sequence: 1,
        eventHash: "hash-a",
        createdAt: "2026-08-07T13:00:00.000Z",
      }),
    };
    service = new AgentToolService(
      scheduling as unknown as SchedulingUseCases,
      audit as never
    );
  });

  it("exposes exactly five deeply immutable and context-free definitions", () => {
    const definitions = service.getDefinitions();

    expect(definitions.map(definition => definition.name)).toEqual([
      "check_availability",
      "schedule_appointment",
      "confirm_appointment",
      "reschedule_appointment",
      "cancel_appointment",
    ]);
    expect(Object.isFrozen(definitions)).toBe(true);
    for (const definition of definitions) {
      expect(Object.keys(definition).sort()).toEqual([
        "description",
        "inputSchema",
        "name",
      ]);
      expect(Object.isFrozen(definition)).toBe(true);
      expect(Object.isFrozen(definition.inputSchema)).toBe(true);
      expect(
        Object.isFrozen(
          (definition.inputSchema as { properties: object }).properties
        )
      ).toBe(true);
      const serialized = JSON.stringify(definition);
      expect(serialized).not.toMatch(
        /clinicId|actorId|requestId|idempotencyKey|repository|postgres|provider|execute/
      );
    }
  });

  it("retains strict JSON Schema constraints from the Zod boundary", () => {
    const definitions = service.getDefinitions();
    const schedule = definitions.find(
      definition => definition.name === "schedule_appointment"
    )!;
    const schema = schedule.inputSchema as {
      additionalProperties: boolean;
      required: string[];
      properties: Record<
        string,
        {
          type?: string;
          format?: string;
          pattern?: string;
          maxLength?: number;
          enum?: string[];
          anyOf?: unknown[];
        }
      >;
    };

    expect(schema.additionalProperties).toBe(false);
    expect(schema.required).toEqual(
      expect.arrayContaining([
        "patientId",
        "serviceId",
        "startsAt",
        "endsAt",
        "type",
      ])
    );
    expect(schema.properties.patientId?.maxLength).toBe(128);
    expect(schema.properties.startsAt).toMatchObject({
      type: "string",
      format: "date-time",
    });
    expect(schema.properties.startsAt?.pattern).toContain("Z|");
    expect(schema.properties.type?.enum).toEqual(["in_person", "online"]);
    expect(schema.properties.notes?.anyOf).toBeDefined();
  });

  it("delegates availability with trusted clinic scope and serializes dates", async () => {
    const result = await service.invoke(
      "check_availability",
      {
        serviceId: "service-a",
        startsAt: STARTS_AT,
        endsAt: ENDS_AT,
      },
      { ...trustedContext, idempotencyKey: undefined }
    );

    expect(scheduling.checkAvailability).toHaveBeenCalledWith({
      clinicId: CLINIC_ID,
      professionalId: null,
      serviceId: "service-a",
      startsAt: new Date(STARTS_AT),
      endsAt: new Date(ENDS_AT),
    });
    expect(result).toEqual({
      available: false,
      professionalId: "professional-a",
      reasons: ["overlap"],
      conflicts: [
        {
          appointmentId: "appointment-existing",
          startsAt: STARTS_AT,
          endsAt: ENDS_AT,
        },
      ],
    });
  });

  it("delegates all four mutations with fixed agent identity and trusted idempotency", async () => {
    await invokeConfirmed(service, "schedule_appointment", {
      patientId: "patient-a",
      serviceId: "service-a",
      startsAt: STARTS_AT,
      endsAt: ENDS_AT,
      type: "in_person",
    });
    await invokeConfirmed(service, "confirm_appointment", {
      appointmentId: "appointment-a",
    });
    await invokeConfirmed(service, "reschedule_appointment", {
      appointmentId: "appointment-a",
      startsAt: STARTS_AT,
      endsAt: ENDS_AT,
    });
    await invokeConfirmed(
      service,
      "cancel_appointment",
      { appointmentId: "appointment-a", reason: "Solicitação do paciente" },
      trustedContext
    );

    const expectedContext = {
      clinicId: CLINIC_ID,
      actor: { type: "agent", id: "agent-a" },
      channel: "whatsapp",
      idempotencyKey: "message-a:tool-a",
    };
    expect(scheduling.schedule).toHaveBeenCalledWith(
      expect.objectContaining({ context: expectedContext })
    );
    expect(scheduling.confirm).toHaveBeenCalledWith({
      context: expectedContext,
      payload: { appointmentId: "appointment-a" },
    });
    expect(scheduling.reschedule).toHaveBeenCalledWith({
      context: expectedContext,
      payload: {
        appointmentId: "appointment-a",
        startsAt: new Date(STARTS_AT),
        endsAt: new Date(ENDS_AT),
      },
    });
    expect(scheduling.cancel).toHaveBeenCalledWith({
      context: expectedContext,
      payload: {
        appointmentId: "appointment-a",
        reason: "Solicitação do paciente",
      },
    });
  });

  it("preserves executed/replayed outcomes and returns only serializable dates", async () => {
    const scheduled = await invokeConfirmed(service, "schedule_appointment", {
      patientId: "patient-a",
      serviceId: "service-a",
      startsAt: STARTS_AT,
      endsAt: ENDS_AT,
      type: "online",
    });
    const confirmed = await invokeConfirmed(service, "confirm_appointment", {
      appointmentId: "appointment-a",
    });

    expect(scheduled).toMatchObject({
      outcome: "executed",
      appointment: { startsAt: STARTS_AT, endsAt: ENDS_AT },
    });
    expect(confirmed).toMatchObject({ outcome: "replayed" });
    expect(JSON.parse(JSON.stringify({ scheduled, confirmed }))).toEqual({
      scheduled,
      confirmed,
    });
  });

  it("gates every mutation before scheduling while leaving availability ungated", async () => {
    const mutations: readonly [MutationToolName, Record<string, unknown>][] = [
      [
        "schedule_appointment",
        {
          patientId: "patient-a",
          serviceId: "service-a",
          startsAt: STARTS_AT,
          endsAt: ENDS_AT,
          type: "in_person",
        },
      ],
      ["confirm_appointment", { appointmentId: "appointment-a" }],
      [
        "reschedule_appointment",
        {
          appointmentId: "appointment-a",
          startsAt: STARTS_AT,
          endsAt: ENDS_AT,
        },
      ],
      ["cancel_appointment", { appointmentId: "appointment-a" }],
    ];

    for (const [toolName, args] of mutations) {
      await expect(
        service.invoke(toolName, args, trustedContext)
      ).rejects.toBeInstanceOf(AgentToolConfirmationRequiredError);
    }

    await expect(
      service.invoke(
        "check_availability",
        { serviceId: "service-a", startsAt: STARTS_AT, endsAt: ENDS_AT },
        trustedContext
      )
    ).resolves.toMatchObject({ available: false });
    expect(scheduling.schedule).not.toHaveBeenCalled();
    expect(scheduling.confirm).not.toHaveBeenCalled();
    expect(scheduling.reschedule).not.toHaveBeenCalled();
    expect(scheduling.cancel).not.toHaveBeenCalled();
    expect(scheduling.checkAvailability).toHaveBeenCalledOnce();
    expect(
      audit.record.mock.calls.slice(0, 4).map(call => call[0].outcome)
    ).toEqual(["denied", "denied", "denied", "denied"]);
  });

  it("strictly validates model arguments before checking confirmation", async () => {
    await expect(
      service.invoke(
        "confirm_appointment",
        {
          appointmentId: "appointment-a",
          confirmation: { confirmationId: "model-controlled" },
        },
        trustedContext
      )
    ).rejects.toBeInstanceOf(AgentToolValidationError);
    expect(scheduling.confirm).not.toHaveBeenCalled();
    expect(audit.record.mock.calls[0]?.[0]).toMatchObject({
      outcome: "denied",
      metadata: {
        arguments: {
          fields: ["appointmentId"],
        },
        result: { errorCode: "AGENT_TOOL_VALIDATION_ERROR" },
      },
    });
    expect(JSON.stringify(audit.record.mock.calls[0]?.[0])).not.toContain(
      "model-controlled"
    );
  });

  it("rejects a confirmation prepared for different exact arguments", async () => {
    const requested = { appointmentId: "appointment-a" };
    const mismatched = createConfirmation(service, "confirm_appointment", {
      appointmentId: "appointment-b",
    });

    await expect(
      service.invoke(
        "confirm_appointment",
        requested,
        trustedContext,
        mismatched
      )
    ).rejects.toBeInstanceOf(AgentToolConfirmationRequiredError);
    expect(scheduling.confirm).not.toHaveBeenCalled();
    expect(audit.record.mock.calls[0]?.[0]).toMatchObject({
      outcome: "denied",
      metadata: {
        result: { errorCode: "AGENT_TOOL_CONFIRMATION_REQUIRED" },
      },
    });
    const serialized = JSON.stringify(audit.record.mock.calls[0]?.[0]);
    expect(serialized).not.toContain(mismatched.argumentsHash);
    expect(serialized).not.toContain(mismatched.confirmedAt);
    expect(serialized).not.toContain(mismatched.expiresAt);
  });

  it("prepares challenges only from strictly valid mutation arguments", () => {
    expect(() =>
      service.prepareConfirmation("check_availability", {
        serviceId: "service-a",
        startsAt: STARTS_AT,
        endsAt: ENDS_AT,
      })
    ).toThrowError(AgentToolUnknownError);
    expect(() =>
      service.prepareConfirmation("confirm_appointment", {
        appointmentId: "appointment-a",
        clinicId: CLINIC_ID,
      })
    ).toThrowError(AgentToolValidationError);
  });

  it.each([
    [
      "unknown field",
      "confirm_appointment",
      { appointmentId: "appointment-a", clinicId: "clinic-b" },
    ],
    [
      "offset-less timestamp",
      "check_availability",
      {
        serviceId: "service-a",
        startsAt: "2026-08-07T13:00:00",
        endsAt: ENDS_AT,
      },
    ],
    [
      "blank optional professional",
      "check_availability",
      {
        professionalId: "",
        serviceId: "service-a",
        startsAt: STARTS_AT,
        endsAt: ENDS_AT,
      },
    ],
    [
      "invalid appointment type",
      "schedule_appointment",
      {
        patientId: "patient-a",
        serviceId: "service-a",
        startsAt: STARTS_AT,
        endsAt: ENDS_AT,
        type: "home_visit",
      },
    ],
    [
      "oversized notes",
      "schedule_appointment",
      {
        patientId: "patient-a",
        serviceId: "service-a",
        startsAt: STARTS_AT,
        endsAt: ENDS_AT,
        type: "in_person",
        notes: "x".repeat(4_001),
      },
    ],
    [
      "oversized cancellation reason",
      "cancel_appointment",
      { appointmentId: "appointment-a", reason: "x".repeat(501) },
    ],
  ])("rejects %s before delegation", async (_case, toolName, args) => {
    await expect(
      service.invoke(toolName, args, trustedContext)
    ).rejects.toBeInstanceOf(AgentToolValidationError);
    expect(
      Object.values(scheduling).some(mock => mock.mock.calls.length > 0)
    ).toBe(false);
  });

  it.each([
    ["clinicId", { ...trustedContext, clinicId: ` ${CLINIC_ID}` }],
    ["actorId", { ...trustedContext, actorId: "x".repeat(129) }],
    ["channel", { ...trustedContext, channel: "api" }],
    ["requestId", { ...trustedContext, requestId: " " }],
    ["idempotencyKey", { ...trustedContext, idempotencyKey: " key" }],
  ])("rejects an invalid trusted %s", async (field, invalidContext) => {
    await expect(
      service.invoke(
        "confirm_appointment",
        { appointmentId: "appointment-a" },
        invalidContext as AgentTrustedContext
      )
    ).rejects.toMatchObject<AgentToolContextError>({
      code: "AGENT_TOOL_CONTEXT_ERROR",
      field,
    });
    expect(scheduling.confirm).not.toHaveBeenCalled();
  });

  it("requires idempotency only for mutation tools", async () => {
    const contextWithoutKey = {
      clinicId: CLINIC_ID,
      actorId: "agent-a",
      channel: "chat",
      requestId: "request-b",
    } as const;

    await expect(
      service.invoke(
        "check_availability",
        {
          serviceId: "service-a",
          startsAt: STARTS_AT,
          endsAt: ENDS_AT,
        },
        contextWithoutKey
      )
    ).resolves.toMatchObject({ available: false });

    await expect(
      service.invoke(
        "confirm_appointment",
        { appointmentId: "appointment-a" },
        contextWithoutKey
      )
    ).rejects.toMatchObject({ field: "idempotencyKey" });
  });

  it("fails unknown names with a stable typed error", async () => {
    await expect(
      service.invoke("query_database", {}, trustedContext)
    ).rejects.toBeInstanceOf(AgentToolUnknownError);
    expect(
      Object.values(scheduling).some(mock => mock.mock.calls.length > 0)
    ).toBe(false);
  });

  it("audits a successful mutation after execution without private arguments", async () => {
    const order: string[] = [];
    scheduling.schedule.mockImplementationOnce(async () => {
      order.push("scheduling");
      return { outcome: "executed", appointment: snapshot };
    });
    audit.record.mockImplementationOnce(async () => {
      order.push("audit");
      return {
        id: "audit-a",
        sequence: 1,
        eventHash: "hash-a",
        createdAt: STARTS_AT,
      };
    });

    await invokeConfirmed(service, "schedule_appointment", {
      patientId: "patient-private",
      professionalId: "professional-a",
      serviceId: "service-a",
      startsAt: STARTS_AT,
      endsAt: ENDS_AT,
      type: "in_person",
      notes: "private clinical note",
    });

    expect(order).toEqual(["scheduling", "audit"]);
    const event = audit.record.mock.calls[0]?.[0];
    expect(event).toMatchObject({
      domain: "agent",
      action: "agent.tool.schedule_appointment",
      outcome: "success",
      actorType: "agent",
      actorId: "agent-a",
      clinicId: CLINIC_ID,
      requestId: "request-a",
      targetType: "appointment",
      targetId: "appointment-a",
      metadata: {
        channel: "whatsapp",
        intent: "schedule_appointment",
        arguments: {
          fields: [
            "endsAt",
            "notes",
            "patientId",
            "professionalId",
            "serviceId",
            "startsAt",
            "type",
          ],
          references: {
            professionalId: "professional-a",
            serviceId: "service-a",
          },
          appointmentType: "in_person",
          hasPatient: true,
          hasProfessional: true,
          hasNotes: true,
          hasReason: false,
        },
        result: {
          commandOutcome: "executed",
          appointmentId: "appointment-a",
          appointmentStatus: "scheduled",
        },
        commandIdempotencyKey: "message-a:tool-a",
        confirmationId: "confirmation-schedule_appointment",
        confirmedBy: "patient",
      },
    });
    const serialized = JSON.stringify(event);
    expect(serialized).not.toContain("patient-private");
    expect(serialized).not.toContain("private clinical note");
    expect(serialized).not.toContain(STARTS_AT);
    expect(serialized).not.toContain(ENDS_AT);
    expect(event.metadata).not.toHaveProperty("argumentsHash");
    expect(event.metadata).not.toHaveProperty("confirmedAt");
    expect(event.metadata).not.toHaveProperty("expiresAt");
  });

  it("audits availability with a minimal structured result and no command key", async () => {
    await service.invoke(
      "check_availability",
      {
        serviceId: "service-a",
        startsAt: STARTS_AT,
        endsAt: ENDS_AT,
      },
      { ...trustedContext, idempotencyKey: undefined }
    );

    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "agent.tool.check_availability",
        outcome: "success",
        targetType: undefined,
        targetId: undefined,
        metadata: expect.objectContaining({
          result: {
            available: false,
            reasons: ["overlap"],
            conflictCount: 1,
          },
        }),
      })
    );
    const metadata = audit.record.mock.calls[0]?.[0]?.metadata;
    expect(metadata).not.toHaveProperty("commandIdempotencyKey");
  });

  it("audits denied arguments and unknown tools without storing raw input", async () => {
    await expect(
      service.invoke(
        "confirm_appointment",
        {
          appointmentId: "appointment-a",
          password: "must-never-be-audited",
        },
        trustedContext
      )
    ).rejects.toBeInstanceOf(AgentToolValidationError);

    expect(audit.record.mock.calls[0]?.[0]).toMatchObject({
      action: "agent.tool.confirm_appointment",
      outcome: "denied",
      metadata: {
        intent: "confirm_appointment",
        result: { errorCode: "AGENT_TOOL_VALIDATION_ERROR" },
      },
    });
    expect(JSON.stringify(audit.record.mock.calls[0]?.[0])).not.toContain(
      "must-never-be-audited"
    );

    audit.record.mockClear();
    await expect(
      service.invoke("query_database", { password: "secret" }, trustedContext)
    ).rejects.toBeInstanceOf(AgentToolUnknownError);
    expect(audit.record.mock.calls[0]?.[0]).toMatchObject({
      action: "agent.tool.unknown",
      outcome: "denied",
      metadata: {
        intent: "unknown",
        arguments: { fields: [] },
        result: { errorCode: "AGENT_TOOL_UNKNOWN" },
      },
    });
    expect(JSON.stringify(audit.record.mock.calls[0]?.[0])).not.toContain(
      "query_database"
    );
  });

  it("audits downstream failures without error messages and rethrows the original", async () => {
    const downstreamError = new Error("private database diagnostic");
    scheduling.confirm.mockRejectedValueOnce(downstreamError);

    await expect(
      invokeConfirmed(service, "confirm_appointment", {
        appointmentId: "appointment-a",
      })
    ).rejects.toBe(downstreamError);

    expect(audit.record.mock.calls[0]?.[0]).toMatchObject({
      action: "agent.tool.confirm_appointment",
      outcome: "failure",
      metadata: {
        result: { errorCode: "Error" },
      },
    });
    expect(JSON.stringify(audit.record.mock.calls[0]?.[0])).not.toContain(
      "private database diagnostic"
    );
  });

  it("derives deterministic audit keys with tenant-safe scope", async () => {
    const secondClinicId = "22222222-2222-4222-8222-222222222222";

    await invokeConfirmed(service, "confirm_appointment", {
      appointmentId: "appointment-a",
    });
    const firstKey = audit.record.mock.calls[0]?.[0]?.idempotencyKey;

    audit.record.mockClear();
    await invokeConfirmed(service, "confirm_appointment", {
      appointmentId: "appointment-a",
    });
    expect(audit.record.mock.calls[0]?.[0]?.idempotencyKey).toBe(firstKey);

    audit.record.mockClear();
    await invokeConfirmed(
      service,
      "confirm_appointment",
      { appointmentId: "appointment-a" },
      { ...trustedContext, clinicId: secondClinicId }
    );
    const secondKey = audit.record.mock.calls[0]?.[0]?.idempotencyKey;
    expect(secondKey).not.toBe(firstKey);

    const canonicalScope = JSON.stringify([
      CLINIC_ID,
      "agent-a",
      "whatsapp",
      "request-a",
      "confirm_appointment",
      "message-a:tool-a",
      "success",
    ]);
    expect(firstKey).toBe(
      `agent-tool:${createHash("sha256").update(canonicalScope).digest("hex")}`
    );
  });

  it("does not audit an invalid trusted scope and propagates audit failures", async () => {
    await expect(
      service.invoke(
        "confirm_appointment",
        { appointmentId: "appointment-a" },
        { ...trustedContext, clinicId: "not-a-uuid" }
      )
    ).rejects.toMatchObject({ field: "clinicId" });
    expect(audit.record).not.toHaveBeenCalled();

    const auditError = new Error("audit unavailable");
    audit.record.mockRejectedValueOnce(auditError);
    await expect(
      invokeConfirmed(service, "confirm_appointment", {
        appointmentId: "appointment-a",
      })
    ).rejects.toBe(auditError);
    expect(scheduling.confirm).toHaveBeenCalledOnce();
  });
});
