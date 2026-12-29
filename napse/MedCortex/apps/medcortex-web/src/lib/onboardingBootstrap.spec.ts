import { afterEach, describe, expect, it, vi } from "vitest";
import {
  OnboardingBootstrapTimeoutError,
  runOnboardingBootstrap,
} from "./onboardingBootstrap";

describe("runOnboardingBootstrap", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("aborts a bootstrap that exceeds its timeout", async () => {
    vi.useFakeTimers();
    let receivedSignal!: AbortSignal;

    const result = runOnboardingBootstrap(
      signal => {
        receivedSignal = signal;
        return new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(signal.reason), {
            once: true,
          });
        });
      },
      { timeoutMs: 100 }
    );
    const rejection = expect(result).rejects.toBeInstanceOf(
      OnboardingBootstrapTimeoutError
    );

    await vi.advanceTimersByTimeAsync(100);

    await rejection;
    expect(receivedSignal.aborted).toBe(true);
  });

  it("returns the operation result and clears the timeout", async () => {
    vi.useFakeTimers();

    await expect(
      runOnboardingBootstrap(async () => "ready", { timeoutMs: 100 })
    ).resolves.toBe("ready");

    expect(vi.getTimerCount()).toBe(0);
  });
});
