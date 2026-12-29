import { z } from "zod";

export const ONBOARDING_STATE_VERSION = 1 as const;

export const ONBOARDING_STEPS = {
  clinicProfile: 1,
  clinicLocation: 2,
  aiAssistant: 3,
  schedule: 4,
  services: 5,
  aiConfiguration: 6,
  whatsappConnection: 7,
  subscriptionBilling: 8,
} as const;

export type OnboardingStep =
  (typeof ONBOARDING_STEPS)[keyof typeof ONBOARDING_STEPS];

export const ONBOARDING_FIRST_STEP = ONBOARDING_STEPS.clinicProfile;
export const ONBOARDING_LAST_STEP = ONBOARDING_STEPS.subscriptionBilling;

export const onboardingStepSchema = z
  .number()
  .int()
  .min(ONBOARDING_FIRST_STEP)
  .max(ONBOARDING_LAST_STEP);

export const onboardingStateSchema = z.object({
  version: z.literal(ONBOARDING_STATE_VERSION),
  step: onboardingStepSchema,
  completedAt: z.string().datetime({ offset: true }).nullable(),
});

export type OnboardingState = z.infer<typeof onboardingStateSchema>;

export function normalizeOnboardingStep(
  value: unknown,
  fallback: OnboardingStep = ONBOARDING_FIRST_STEP
): OnboardingStep {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;

  const step = Math.trunc(parsed);
  return Math.min(
    ONBOARDING_LAST_STEP,
    Math.max(ONBOARDING_FIRST_STEP, step)
  ) as OnboardingStep;
}
