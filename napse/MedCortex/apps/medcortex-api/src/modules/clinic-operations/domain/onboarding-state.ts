import {
  ONBOARDING_LAST_STEP,
  ONBOARDING_STATE_VERSION,
  type OnboardingStep,
} from "cortexos-contracts/onboarding";

export type PersistedOnboardingState = {
  version: number;
  step: OnboardingStep;
  completedAt: string | null;
};

export type OnboardingTransitionCommand = {
  version: number;
  toStep: OnboardingStep;
  complete: boolean;
};

export type OnboardingTransitionDecision = PersistedOnboardingState & {
  changed: boolean;
};

export class OnboardingVersionConflictError extends Error {
  constructor() {
    super("Versao do onboarding incompativel.");
    this.name = "OnboardingVersionConflictError";
  }
}

export class InvalidOnboardingCompletionError extends Error {
  constructor() {
    super("A conclusao exige a ultima etapa do onboarding.");
    this.name = "InvalidOnboardingCompletionError";
  }
}

export function decideOnboardingTransition(
  current: PersistedOnboardingState,
  command: OnboardingTransitionCommand,
  occurredAt: string
): OnboardingTransitionDecision {
  if (
    current.version !== ONBOARDING_STATE_VERSION ||
    command.version !== ONBOARDING_STATE_VERSION
  ) {
    throw new OnboardingVersionConflictError();
  }

  if (command.complete && command.toStep !== ONBOARDING_LAST_STEP) {
    throw new InvalidOnboardingCompletionError();
  }

  if (current.completedAt) {
    return { ...current, changed: false };
  }

  const step = Math.max(current.step, command.toStep) as OnboardingStep;
  const completedAt = command.complete ? occurredAt : null;

  return {
    version: ONBOARDING_STATE_VERSION,
    step,
    completedAt,
    changed: step !== current.step || completedAt !== current.completedAt,
  };
}
