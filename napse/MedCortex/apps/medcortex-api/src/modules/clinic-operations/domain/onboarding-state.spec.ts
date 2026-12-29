import { describe, expect, it } from "vitest";
import {
  decideOnboardingTransition,
  InvalidOnboardingCompletionError,
  OnboardingVersionConflictError,
} from "./onboarding-state.js";

const occurredAt = "2026-07-26T20:00:00.000Z";

describe("onboarding state transition", () => {
  it("advances monotonically", () => {
    expect(
      decideOnboardingTransition(
        { version: 1, step: 4, completedAt: null },
        { version: 1, toStep: 6, complete: false },
        occurredAt
      )
    ).toEqual({
      version: 1,
      step: 6,
      completedAt: null,
      changed: true,
    });
  });

  it("is idempotent and never regresses", () => {
    expect(
      decideOnboardingTransition(
        { version: 1, step: 6, completedAt: null },
        { version: 1, toStep: 4, complete: false },
        occurredAt
      )
    ).toEqual({
      version: 1,
      step: 6,
      completedAt: null,
      changed: false,
    });
  });

  it("keeps a completed state immutable", () => {
    expect(
      decideOnboardingTransition(
        { version: 1, step: 8, completedAt: occurredAt },
        { version: 1, toStep: 8, complete: true },
        "2026-07-27T20:00:00.000Z"
      )
    ).toEqual({
      version: 1,
      step: 8,
      completedAt: occurredAt,
      changed: false,
    });
  });

  it("rejects incompatible versions and early completion", () => {
    expect(() =>
      decideOnboardingTransition(
        { version: 1, step: 4, completedAt: null },
        { version: 2, toStep: 5, complete: false },
        occurredAt
      )
    ).toThrow(OnboardingVersionConflictError);
    expect(() =>
      decideOnboardingTransition(
        { version: 1, step: 7, completedAt: null },
        { version: 1, toStep: 7, complete: true },
        occurredAt
      )
    ).toThrow(InvalidOnboardingCompletionError);
  });
});
