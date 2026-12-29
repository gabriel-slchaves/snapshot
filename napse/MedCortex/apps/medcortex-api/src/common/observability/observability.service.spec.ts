import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Logger } from "pino";

vi.mock("../../modules/infrastructure/infrastructure.module.js", () => ({
  CORTEXOS_API_LOGGER: Symbol("CORTEXOS_API_LOGGER"),
}));

import { ObservabilityService } from "./observability.service.js";

function makeLogger(): { logger: Logger; info: ReturnType<typeof vi.fn> } {
  const info = vi.fn();
  return {
    logger: { info } as unknown as Logger,
    info,
  };
}

describe("ObservabilityService.logIntegration", () => {
  let info: ReturnType<typeof vi.fn>;
  let service: ObservabilityService;

  beforeEach(() => {
    const mocks = makeLogger();
    info = mocks.info;
    service = new ObservabilityService(mocks.logger);
  });

  it("keeps the structured record unchanged without details", () => {
    service.logIntegration({
      integration: "stripe",
      operation: "charge",
      status: "ok",
      requestId: "req-123",
      durationMs: 42,
    });

    const [rawRecord, message] = info.mock.calls[0] as [unknown, string];
    const record = rawRecord as Record<string, unknown>;
    expect(message).toBe("Integration operation");
    expect(record).toMatchObject({
      integration: "stripe",
      operation: "charge",
      status: "ok",
      requestId: "req-123",
      durationMs: 42,
    });
    expect("details" in record).toBe(false);
  });

  it("redacts nested sensitive details and preserves safe details", () => {
    service.logIntegration({
      integration: "auth",
      operation: "login",
      status: "started",
      details: {
        nested: {
          password: "super-secret",
          email: "user@example.com",
          message: "private message",
          safeField: "visible",
        },
      },
    });

    const [rawRecord] = info.mock.calls[0] as [unknown];
    const record = rawRecord as Record<string, unknown>;
    const details = record["details"] as Record<string, unknown>;
    const nested = details["nested"] as Record<string, unknown>;
    expect(nested).toEqual({
      password: "[REDACTED]",
      email: "[REDACTED]",
      message: "[REDACTED]",
      safeField: "visible",
    });
  });

  it("does not let details override root fields", () => {
    service.logIntegration({
      integration: "real-integration",
      operation: "real-operation",
      status: "skipped",
      requestId: "real-request",
      details: {
        integration: "evil-integration",
        operation: "evil-operation",
        status: "failed",
        requestId: "evil-request",
        tenantId: "injected-tenant",
      },
    });

    const [rawRecord] = info.mock.calls[0] as [unknown];
    const record = rawRecord as Record<string, unknown>;
    expect(record).toMatchObject({
      integration: "real-integration",
      operation: "real-operation",
      status: "skipped",
      requestId: "real-request",
    });
    expect("tenantId" in record).toBe(false);
  });

  it("does not mutate input details", () => {
    const details = {
      password: "do-not-touch",
      safeKey: "safe-value",
    };

    service.logIntegration({
      integration: "auth",
      operation: "login",
      status: "ok",
      details,
    });

    expect(details).toEqual({
      password: "do-not-touch",
      safeKey: "safe-value",
    });
  });
});
