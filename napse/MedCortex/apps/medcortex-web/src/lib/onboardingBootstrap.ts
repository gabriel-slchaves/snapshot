export const ONBOARDING_BOOTSTRAP_TIMEOUT_MS = 10_000;

export class OnboardingBootstrapTimeoutError extends Error {
  constructor() {
    super("Onboarding bootstrap timed out.");
    this.name = "OnboardingBootstrapTimeoutError";
  }
}

type RunOnboardingBootstrapOptions = {
  timeoutMs?: number;
  cancellationSignal?: AbortSignal;
};

export async function runOnboardingBootstrap<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  {
    timeoutMs = ONBOARDING_BOOTSTRAP_TIMEOUT_MS,
    cancellationSignal,
  }: RunOnboardingBootstrapOptions = {}
): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;

  const cancel = () => controller.abort(cancellationSignal?.reason);
  if (cancellationSignal?.aborted) {
    cancel();
  } else {
    cancellationSignal?.addEventListener("abort", cancel, { once: true });
  }

  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort(new OnboardingBootstrapTimeoutError());
  }, timeoutMs);

  try {
    return await operation(controller.signal);
  } catch (error) {
    if (timedOut) {
      throw new OnboardingBootstrapTimeoutError();
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    cancellationSignal?.removeEventListener("abort", cancel);
  }
}
