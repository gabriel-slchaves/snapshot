import { describe, expect, it, vi } from "vitest";
import type {
  AtomicSchedulingCommand,
  AvailabilityQuery,
  IdempotentSchedulingCommandResult,
  SchedulingPort,
} from "../../clinic-operations/application/scheduling.port.js";
import {
  SchedulingIdempotencyConflictError,
  SchedulingUseCases,
  SchedulingValidationError,
} from "../../clinic-operations/application/scheduling.use-cases.js";
import type { MutationConfirmation } from "./agent-confirmation.js";
import { AgentToolService } from "./agent-tool.service.js";
import type { AgentTrustedContext } from "./agent-tool.types.js";

const CLINIC_ID = "11111111-1111-4111-8111-111111111111";
const STARTS_AT = "2026-08-07T13:00:00.000Z";
const ENDS_AT = "2026-08-07T13:30:00.000Z";

class AtomicReliabilityPort implements SchedulingPort {
  readonly commands = new Map<
    string,
    {
      command: AtomicSchedulingCommand["envelope"]["command"];
      hash: string;
      result: IdempotentSchedulingCommandResult;
    }
  >();
  readonly occupiedSlots = new Set<string>();
  appointmentMutations = 0;
  notificationEffects = 0;

  async checkAvailability(_query: AvailabilityQuery) {
    return {
      available: true,
      professionalId: "professional-a",
      reasons: [],
      conflicts: [],
    };
  }

  async executeAtomicCommand(
    command: AtomicSchedulingCommand
  ): Promise<IdempotentSchedulingCommandResult> {
    const scope = [
      command.context.clinicId,
      command.context.actor.type,
      command.context.actor.id,
      command.context.idempotencyKey,
    ].join(":");
    const persisted = this.commands.get(scope);
    if (persisted) {
      if (
        persisted.command === command.envelope.command &&
        persisted.hash === command.payloadHash &&
        persisted.result.outcome !== "conflict"
      ) {
        return {
          outcome: "replayed",
          appointment: persisted.result.appointment,
        };
      }
      return {
        outcome: "conflict",
        existingCommand: persisted.command,
      };
    }
    if (command.envelope.command !== "schedule") {
      throw new Error("Reliability port only accepts schedule commands.");
    }

    const payload = command.envelope.payload;
    const slot = [
      command.context.clinicId,
      payload.professionalId ?? "professional-a",
      payload.startsAt.toISOString(),
      payload.endsAt.toISOString(),
    ].join(":");
    if (this.occupiedSlots.has(slot)) {
      throw new SchedulingValidationError(
        "startsAt",
        "O horário já foi ocupado."
      );
    }

    this.occupiedSlots.add(slot);
    this.appointmentMutations += 1;
    this.notificationEffects += 1;
    const result: IdempotentSchedulingCommandResult = {
      outcome: "executed",
      appointment: {
        id: `appointment-${this.appointmentMutations}`,
        clinicId: command.context.clinicId,
        patientId: payload.patientId,
        professionalId: payload.professionalId ?? "professional-a",
        serviceId: payload.serviceId,
        startsAt: payload.startsAt,
        endsAt: payload.endsAt,
        status: "scheduled",
        type: payload.type,
      },
    };
    this.commands.set(scope, {
      command: command.envelope.command,
      hash: command.payloadHash,
      result,
    });
    return result;
  }
}

function context(
  idempotencyKey: string,
  requestId = idempotencyKey
): AgentTrustedContext {
  return {
    clinicId: CLINIC_ID,
    actorId: "agent-reliability",
    channel: "whatsapp",
    requestId,
    idempotencyKey,
  };
}

function scheduleArguments(overrides: Record<string, unknown> = {}) {
  return {
    patientId: "patient-a",
    professionalId: "professional-a",
    serviceId: "service-a",
    startsAt: STARTS_AT,
    endsAt: ENDS_AT,
    type: "in_person",
    ...overrides,
  };
}

function confirmation(
  service: AgentToolService,
  args: Record<string, unknown>
): MutationConfirmation {
  const challenge = service.prepareConfirmation("schedule_appointment", args);
  const now = Date.now();
  return {
    confirmationId: `confirmation-${challenge.argumentsHash.slice(0, 12)}`,
    toolName: "schedule_appointment",
    argumentsHash: challenge.argumentsHash,
    confirmedBy: "patient",
    confirmedAt: new Date(now - 1_000).toISOString(),
    expiresAt: new Date(now + 14 * 60_000).toISOString(),
  };
}

function createService() {
  const port = new AtomicReliabilityPort();
  const audit = { record: vi.fn().mockResolvedValue({}) };
  const service = new AgentToolService(
    new SchedulingUseCases(port),
    audit as never
  );
  return { port, service };
}

describe("AgentToolService scheduling reliability", () => {
  it("executes once and replays concurrent requests and provider retries", async () => {
    const { port, service } = createService();
    const args = scheduleArguments();
    const trusted = context("same-command");
    const trustedConfirmation = confirmation(service, args);

    const concurrent = await Promise.all([
      service.invoke(
        "schedule_appointment",
        args,
        trusted,
        trustedConfirmation
      ),
      service.invoke(
        "schedule_appointment",
        args,
        trusted,
        trustedConfirmation
      ),
    ]);
    const retry = await service.invoke(
      "schedule_appointment",
      args,
      trusted,
      trustedConfirmation
    );

    expect(concurrent.map(result => result.outcome).sort()).toEqual([
      "executed",
      "replayed",
    ]);
    expect(retry.outcome).toBe("replayed");
    expect(port.appointmentMutations).toBe(1);
    expect(port.notificationEffects).toBe(1);
    expect(port.commands.size).toBe(1);
  });

  it("rejects reuse of the same key with changed payload without side effects", async () => {
    const { port, service } = createService();
    const original = scheduleArguments();
    const changed = scheduleArguments({ notes: "changed payload" });
    const trusted = context("payload-conflict");

    await service.invoke(
      "schedule_appointment",
      original,
      trusted,
      confirmation(service, original)
    );
    await expect(
      service.invoke(
        "schedule_appointment",
        changed,
        trusted,
        confirmation(service, changed)
      )
    ).rejects.toBeInstanceOf(SchedulingIdempotencyConflictError);

    expect(port.appointmentMutations).toBe(1);
    expect(port.notificationEffects).toBe(1);
    expect(port.commands.size).toBe(1);
  });

  it("allows at most one concurrent command with different keys for the same slot", async () => {
    const { port, service } = createService();
    const args = scheduleArguments();
    const trustedConfirmation = confirmation(service, args);
    const settled = await Promise.allSettled([
      service.invoke(
        "schedule_appointment",
        args,
        context("slot-a", "request-slot-a"),
        trustedConfirmation
      ),
      service.invoke(
        "schedule_appointment",
        args,
        context("slot-b", "request-slot-b"),
        trustedConfirmation
      ),
    ]);

    expect(
      settled.filter(result => result.status === "fulfilled")
    ).toHaveLength(1);
    const rejected = settled.find(result => result.status === "rejected");
    expect(rejected).toMatchObject({
      status: "rejected",
      reason: {
        code: "SCHEDULING_VALIDATION_ERROR",
        field: "startsAt",
      },
    });
    expect(port.appointmentMutations).toBe(1);
    expect(port.notificationEffects).toBe(1);
  });
});
