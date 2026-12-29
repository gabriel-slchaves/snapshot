import { describe, expect, it } from "vitest";
import {
  AgentToolConfirmationRequiredError,
  prepareConfirmationChallenge,
  validateConfirmation,
  type ConfirmationChallenge,
  type MutationConfirmation,
} from "./agent-confirmation.js";

const NOW = new Date("2026-08-07T13:05:00.000Z");
const CONFIRMED_AT = "2026-08-07T13:00:00.000Z";
const EXPIRES_AT = "2026-08-07T13:10:00.000Z";

function challenge(): ConfirmationChallenge {
  return prepareConfirmationChallenge("confirm_appointment", {
    appointmentId: "appointment-a",
  });
}

function confirmation(
  target = challenge(),
  overrides: Partial<MutationConfirmation> = {}
): MutationConfirmation {
  return {
    confirmationId: "confirmation-a",
    toolName: target.toolName,
    argumentsHash: target.argumentsHash,
    confirmedBy: "patient",
    confirmedAt: CONFIRMED_AT,
    expiresAt: EXPIRES_AT,
    ...overrides,
  };
}

describe("agent mutation confirmation", () => {
  it("binds a confirmation to the exact tool and canonical arguments", () => {
    const first = prepareConfirmationChallenge("schedule_appointment", {
      patientId: "patient-a",
      serviceId: "service-a",
      startsAt: "2026-08-07T13:00:00.000Z",
      endsAt: "2026-08-07T13:30:00.000Z",
      type: "online",
    });
    const reordered = prepareConfirmationChallenge("schedule_appointment", {
      type: "online",
      endsAt: "2026-08-07T13:30:00.000Z",
      startsAt: "2026-08-07T13:00:00.000Z",
      serviceId: "service-a",
      patientId: "patient-a",
    });
    const changed = prepareConfirmationChallenge("schedule_appointment", {
      patientId: "patient-a",
      serviceId: "service-a",
      startsAt: "2026-08-07T14:00:00.000Z",
      endsAt: "2026-08-07T14:30:00.000Z",
      type: "online",
    });

    expect(reordered.argumentsHash).toBe(first.argumentsHash);
    expect(changed.argumentsHash).not.toBe(first.argumentsHash);
    expect(
      prepareConfirmationChallenge("cancel_appointment", {
        appointmentId: "appointment-a",
      }).argumentsHash
    ).not.toBe(challenge().argumentsHash);
  });

  it("returns a challenge without patient, note, reason or time values", () => {
    const result = prepareConfirmationChallenge("schedule_appointment", {
      patientId: "patient-private",
      professionalId: "professional-a",
      serviceId: "service-a",
      startsAt: "2026-08-07T13:00:00.000Z",
      endsAt: "2026-08-07T13:30:00.000Z",
      type: "in_person",
      notes: "private note",
      reason: "private reason",
    });
    const serialized = JSON.stringify(result);

    expect(result.argumentsHash).toMatch(/^[0-9a-f]{64}$/);
    expect(serialized).not.toContain("patient-private");
    expect(serialized).not.toContain("private note");
    expect(serialized).not.toContain("private reason");
    expect(serialized).not.toContain("2026-08-07");
  });

  it("accepts a valid exact confirmation", () => {
    const target = challenge();
    expect(validateConfirmation(confirmation(target), target, NOW)).toEqual(
      confirmation(target)
    );
  });

  it.each([
    ["missing", undefined],
    ["malformed", { confirmationId: "x" }],
    [
      "wrong tool",
      confirmation(challenge(), { toolName: "cancel_appointment" }),
    ],
    [
      "wrong hash",
      confirmation(challenge(), { argumentsHash: "0".repeat(64) }),
    ],
    [
      "future",
      confirmation(challenge(), {
        confirmedAt: "2026-08-07T13:06:00.000Z",
        expiresAt: "2026-08-07T13:10:00.000Z",
      }),
    ],
    [
      "expired",
      confirmation(challenge(), {
        confirmedAt: "2026-08-07T12:40:00.000Z",
        expiresAt: "2026-08-07T13:05:00.000Z",
      }),
    ],
    [
      "window above 15 minutes",
      confirmation(challenge(), {
        confirmedAt: "2026-08-07T12:59:00.000Z",
        expiresAt: "2026-08-07T13:15:00.001Z",
      }),
    ],
  ])("rejects a %s confirmation with a safe challenge", (_case, candidate) => {
    const target = challenge();
    expect(() => validateConfirmation(candidate, target, NOW)).toThrowError(
      AgentToolConfirmationRequiredError
    );
    try {
      validateConfirmation(candidate, target, NOW);
    } catch (error) {
      expect(error).toMatchObject({
        code: "AGENT_TOOL_CONFIRMATION_REQUIRED",
        challenge: target,
      });
      expect(JSON.stringify(error)).not.toContain("patient");
    }
  });
});
