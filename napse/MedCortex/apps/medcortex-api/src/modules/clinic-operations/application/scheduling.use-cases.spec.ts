import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
  AppointmentSnapshot,
  AtomicSchedulingCommand,
  AvailabilityQuery,
  IdempotentSchedulingCommandResult,
  SchedulePayload,
  SchedulingCommandContext,
  SchedulingPort,
} from "./scheduling.port.js";
import {
  computeSchedulingPayloadHash,
  SchedulingIdempotencyConflictError,
  SchedulingUseCases,
  SchedulingValidationError,
} from "./scheduling.use-cases.js";

function context(
  overrides: Partial<SchedulingCommandContext> = {}
): SchedulingCommandContext {
  return {
    clinicId: "clinic-a",
    actor: { type: "user", id: "actor-a" },
    channel: "agenda",
    idempotencyKey: "command-a",
    ...overrides,
  };
}

function interval(minutes = 30) {
  const startsAt = new Date("2026-09-15T14:00:00.000Z");
  return {
    startsAt,
    endsAt: new Date(startsAt.getTime() + minutes * 60_000),
  };
}

function schedulePayload(
  overrides: Partial<SchedulePayload> = {}
): SchedulePayload {
  return {
    patientId: "patient-a",
    professionalId: "professional-a",
    serviceId: "service-a",
    type: "presential",
    ...interval(),
    ...overrides,
  };
}

function snapshot(
  overrides: Partial<AppointmentSnapshot> = {}
): AppointmentSnapshot {
  return {
    id: "appointment-a",
    clinicId: "clinic-a",
    patientId: "patient-a",
    professionalId: "professional-a",
    serviceId: "service-a",
    ...interval(),
    status: "scheduled",
    type: "presential",
    ...overrides,
  };
}

function success(
  outcome: "executed" | "replayed" = "executed"
): IdempotentSchedulingCommandResult {
  return { outcome, appointment: snapshot() };
}

describe("SchedulingUseCases", () => {
  const checkAvailability = vi.fn<SchedulingPort["checkAvailability"]>();
  const executeAtomicCommand = vi.fn<SchedulingPort["executeAtomicCommand"]>();
  const port: SchedulingPort = {
    checkAvailability,
    executeAtomicCommand,
  };
  const useCases = new SchedulingUseCases(port);

  beforeEach(() => {
    vi.clearAllMocks();
    checkAvailability.mockResolvedValue({
      available: true,
      professionalId: "professional-a",
      reasons: [],
      conflicts: [],
    });
    executeAtomicCommand.mockResolvedValue(success());
  });

  it("checks one interval without fabricating slots", async () => {
    const query: AvailabilityQuery = {
      clinicId: "clinic-a",
      professionalId: "professional-a",
      serviceId: "service-a",
      ...interval(),
    };

    const result = await useCases.checkAvailability(query);

    expect(checkAvailability).toHaveBeenCalledOnce();
    expect(checkAvailability).toHaveBeenCalledWith(query);
    expect(executeAtomicCommand).not.toHaveBeenCalled();
    expect(result).not.toHaveProperty("slots");
  });

  it.each([
    ["blank clinic", { clinicId: "" }],
    ["blank service", { serviceId: "" }],
    ["blank professional", { professionalId: " " }],
    ["interval below minimum", interval(4)],
    ["interval above maximum", interval(601)],
    [
      "invalid date",
      {
        startsAt: new Date("invalid"),
        endsAt: new Date("2026-09-15T14:30:00.000Z"),
      },
    ],
  ])("rejects invalid availability input: %s", async (_name, override) => {
    const query = {
      clinicId: "clinic-a",
      serviceId: "service-a",
      ...interval(),
      ...override,
    } as AvailabilityQuery;

    await expect(useCases.checkAvailability(query)).rejects.toBeInstanceOf(
      SchedulingValidationError
    );
    expect(checkAvailability).not.toHaveBeenCalled();
  });

  it("delegates schedule once with its context, envelope and hash", async () => {
    const commandContext = context();
    const payload = schedulePayload();

    await useCases.schedule({ context: commandContext, payload });

    expect(executeAtomicCommand).toHaveBeenCalledOnce();
    expect(executeAtomicCommand).toHaveBeenCalledWith({
      context: commandContext,
      envelope: { command: "schedule", payload },
      payloadHash: expect.stringMatching(/^[0-9a-f]{64}$/),
    });
  });

  it("delegates confirm once with a discriminated envelope", async () => {
    const commandContext = context();
    const payload = { appointmentId: "appointment-a" };

    await useCases.confirm({ context: commandContext, payload });

    expect(executeAtomicCommand).toHaveBeenCalledOnce();
    expect(executeAtomicCommand).toHaveBeenCalledWith({
      context: commandContext,
      envelope: { command: "confirm", payload },
      payloadHash: expect.stringMatching(/^[0-9a-f]{64}$/),
    });
  });

  it("delegates reschedule once with a discriminated envelope", async () => {
    const commandContext = context();
    const payload = {
      appointmentId: "appointment-a",
      professionalId: "professional-b",
      ...interval(45),
    };

    await useCases.reschedule({ context: commandContext, payload });

    expect(executeAtomicCommand).toHaveBeenCalledOnce();
    expect(executeAtomicCommand).toHaveBeenCalledWith({
      context: commandContext,
      envelope: { command: "reschedule", payload },
      payloadHash: expect.stringMatching(/^[0-9a-f]{64}$/),
    });
  });

  it("delegates cancel once with a discriminated envelope", async () => {
    const commandContext = context();
    const payload = {
      appointmentId: "appointment-a",
      reason: "Solicitação administrativa",
    };

    await useCases.cancel({ context: commandContext, payload });

    expect(executeAtomicCommand).toHaveBeenCalledOnce();
    expect(executeAtomicCommand).toHaveBeenCalledWith({
      context: commandContext,
      envelope: { command: "cancel", payload },
      payloadHash: expect.stringMatching(/^[0-9a-f]{64}$/),
    });
  });

  it("passes identical literal keys unchanged under separate scopes", async () => {
    const sharedKey = "shared-key";
    const first = context({
      clinicId: "clinic-a",
      actor: { type: "user", id: "actor-a" },
      idempotencyKey: sharedKey,
    });
    const second = context({
      clinicId: "clinic-b",
      actor: { type: "agent", id: "actor-b" },
      idempotencyKey: sharedKey,
    });

    await useCases.confirm({
      context: first,
      payload: { appointmentId: "appointment-a" },
    });
    await useCases.confirm({
      context: second,
      payload: { appointmentId: "appointment-b" },
    });

    const calls = executeAtomicCommand.mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0][0].context).toBe(first);
    expect(calls[1][0].context).toBe(second);
  });

  it.each(["executed", "replayed"] as const)(
    "preserves the %s outcome",
    async outcome => {
      executeAtomicCommand.mockResolvedValue(success(outcome));

      const result = await useCases.confirm({
        context: context(),
        payload: { appointmentId: "appointment-a" },
      });

      expect(result.outcome).toBe(outcome);
    }
  );

  it("maps a conflict without exposing a request hash", async () => {
    executeAtomicCommand.mockResolvedValue({
      outcome: "conflict",
      existingCommand: "reschedule",
    });

    const error = await useCases
      .confirm({
        context: context(),
        payload: { appointmentId: "appointment-a" },
      })
      .catch((value: unknown) => value);

    expect(error).toBeInstanceOf(SchedulingIdempotencyConflictError);
    expect(error).toMatchObject({
      code: "SCHEDULING_IDEMPOTENCY_CONFLICT",
      existingCommand: "reschedule",
    });
    expect(error).not.toHaveProperty("payloadHash");
  });

  it.each([
    ["blank key", context({ idempotencyKey: "" })],
    ["trimmed key", context({ idempotencyKey: " key " })],
    ["oversized key", context({ idempotencyKey: "k".repeat(257) })],
    ["blank clinic", context({ clinicId: "" })],
    ["blank actor", context({ actor: { type: "user", id: "" } })],
    [
      "invalid actor type",
      context({ actor: { type: "invalid" as never, id: "actor-a" } }),
    ],
    ["invalid channel", context({ channel: "invalid" as never })],
  ])(
    "rejects invalid command context before the port: %s",
    async (_name, ctx) => {
      await expect(
        useCases.confirm({
          context: ctx,
          payload: { appointmentId: "appointment-a" },
        })
      ).rejects.toBeInstanceOf(SchedulingValidationError);
      expect(executeAtomicCommand).not.toHaveBeenCalled();
    }
  );

  it.each([
    [
      "schedule patient",
      () =>
        useCases.schedule({
          context: context(),
          payload: schedulePayload({ patientId: "" }),
        }),
    ],
    [
      "schedule service",
      () =>
        useCases.schedule({
          context: context(),
          payload: schedulePayload({ serviceId: "" }),
        }),
    ],
    [
      "schedule type",
      () =>
        useCases.schedule({
          context: context(),
          payload: schedulePayload({ type: "" }),
        }),
    ],
    [
      "schedule interval",
      () =>
        useCases.schedule({
          context: context(),
          payload: schedulePayload(interval(4)),
        }),
    ],
    [
      "schedule notes",
      () =>
        useCases.schedule({
          context: context(),
          payload: schedulePayload({ notes: "n".repeat(4_001) }),
        }),
    ],
    [
      "confirm appointment",
      () =>
        useCases.confirm({
          context: context(),
          payload: { appointmentId: "" },
        }),
    ],
    [
      "reschedule interval",
      () =>
        useCases.reschedule({
          context: context(),
          payload: { appointmentId: "appointment-a", ...interval(601) },
        }),
    ],
    [
      "cancel reason",
      () =>
        useCases.cancel({
          context: context(),
          payload: {
            appointmentId: "appointment-a",
            reason: "r".repeat(501),
          },
        }),
    ],
  ])("validates payload without an HTTP schema: %s", async (_name, action) => {
    await expect(action()).rejects.toBeInstanceOf(SchedulingValidationError);
    expect(executeAtomicCommand).not.toHaveBeenCalled();
  });

  it("includes optional command fields in the payload hash", async () => {
    const hashes: string[] = [];
    executeAtomicCommand.mockImplementation(
      async (command: AtomicSchedulingCommand) => {
        hashes.push(command.payloadHash);
        return success();
      }
    );

    await useCases.schedule({
      context: context({ idempotencyKey: "schedule-a" }),
      payload: schedulePayload({ notes: "nota a" }),
    });
    await useCases.schedule({
      context: context({ idempotencyKey: "schedule-b" }),
      payload: schedulePayload({ notes: "nota b" }),
    });
    await useCases.cancel({
      context: context({ idempotencyKey: "cancel-a" }),
      payload: { appointmentId: "appointment-a", reason: "motivo a" },
    });
    await useCases.cancel({
      context: context({ idempotencyKey: "cancel-b" }),
      payload: { appointmentId: "appointment-a", reason: "motivo b" },
    });

    expect(new Set(hashes).size).toBe(4);
  });
});

describe("computeSchedulingPayloadHash", () => {
  it("is deterministic across recursively reordered object keys", () => {
    const first = {
      z: 1,
      nested: { b: 2, a: { y: true, x: false } },
    };
    const second = {
      nested: { a: { x: false, y: true }, b: 2 },
      z: 1,
    };

    expect(computeSchedulingPayloadHash(first)).toBe(
      computeSchedulingPayloadHash(second)
    );
  });

  it("preserves array order and serializes Dates as ISO strings", () => {
    const date = new Date("2026-09-15T14:00:00.000Z");

    expect(computeSchedulingPayloadHash({ items: [1, 2], date })).not.toBe(
      computeSchedulingPayloadHash({ items: [2, 1], date })
    );
    expect(computeSchedulingPayloadHash({ date })).toBe(
      computeSchedulingPayloadHash({ date: date.toISOString() })
    );
  });

  it("ignores undefined object fields but preserves null", () => {
    expect(computeSchedulingPayloadHash({ value: 1, missing: undefined })).toBe(
      computeSchedulingPayloadHash({ value: 1 })
    );
    expect(computeSchedulingPayloadHash({ value: null })).not.toBe(
      computeSchedulingPayloadHash({})
    );
  });

  it.each([
    { value: new Date("invalid") },
    { value: Number.NaN },
    { value: Number.POSITIVE_INFINITY },
    { value: new Map() },
    { value: /unsupported/ },
  ])("rejects unsupported canonical input: %#", invalid => {
    expect(() => computeSchedulingPayloadHash(invalid)).toThrow(
      SchedulingValidationError
    );
  });
});
