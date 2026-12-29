import { describe, expect, it } from "vitest";
import { resolveCapabilityState } from "./capability.policy.js";

const enabledChecks = {
  flagEnabled: true,
  implemented: true,
  configured: true,
  planEligible: true,
  providerHealth: "healthy" as const,
};

describe("capability policy", () => {
  it("fails closed when the independent flag is disabled", () => {
    expect(
      resolveCapabilityState("whatsapp_evolution", {
        ...enabledChecks,
        flagEnabled: false,
      })
    ).toMatchObject({
      available: false,
      reason: "disabled_by_flag",
    });
  });

  it("does not advertise incomplete or misconfigured implementations", () => {
    expect(
      resolveCapabilityState("google_oauth", {
        ...enabledChecks,
        implemented: false,
      }).reason
    ).toBe("not_implemented");
    expect(
      resolveCapabilityState("whatsapp_meta", {
        ...enabledChecks,
        configured: false,
      }).reason
    ).toBe("not_configured");
  });

  it("applies plan and provider health after configuration", () => {
    expect(
      resolveCapabilityState("subscription_billing", {
        ...enabledChecks,
        planEligible: false,
      }).reason
    ).toBe("plan_restricted");
    expect(
      resolveCapabilityState("whatsapp_evolution", {
        ...enabledChecks,
        providerHealth: "unhealthy",
      }).reason
    ).toBe("provider_unhealthy");
  });

  it("allows unknown health but exposes it to the client", () => {
    expect(
      resolveCapabilityState("whatsapp_evolution", {
        ...enabledChecks,
        providerHealth: "unknown",
      })
    ).toMatchObject({
      available: true,
      reason: "enabled",
      checks: { providerHealth: "unknown" },
    });
  });
});
