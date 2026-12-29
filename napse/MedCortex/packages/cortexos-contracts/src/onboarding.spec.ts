import { describe, expect, it } from "vitest";
import {
  normalizeOnboardingStep,
  ONBOARDING_LAST_STEP,
  ONBOARDING_STATE_VERSION,
  ONBOARDING_STEPS,
  onboardingStateSchema,
} from "./onboarding.js";

describe("onboarding contract", () => {
  it("keeps one versioned canonical sequence", () => {
    expect(ONBOARDING_STATE_VERSION).toBe(1);
    expect(Object.values(ONBOARDING_STEPS)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(ONBOARDING_LAST_STEP).toBe(8);
  });

  it("normalizes legacy numeric progress into the supported range", () => {
    expect(normalizeOnboardingStep(null)).toBe(1);
    expect(normalizeOnboardingStep(0)).toBe(1);
    expect(normalizeOnboardingStep("5")).toBe(5);
    expect(normalizeOnboardingStep(99)).toBe(8);
  });

  it("requires the current version and a valid step", () => {
    expect(
      onboardingStateSchema.safeParse({
        version: 1,
        step: 7,
        completedAt: null,
      }).success
    ).toBe(true);
    expect(
      onboardingStateSchema.safeParse({
        version: 2,
        step: 7,
        completedAt: null,
      }).success
    ).toBe(false);
  });
});
