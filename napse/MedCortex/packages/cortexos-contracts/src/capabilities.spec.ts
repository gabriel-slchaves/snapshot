import { describe, expect, it } from "vitest";
import { CAPABILITY_KEYS, clinicCapabilitiesSchema } from "./capabilities.js";

describe("clinic capabilities contract", () => {
  it("requires an explicit server state for every capability", () => {
    const capabilities = Object.fromEntries(
      CAPABILITY_KEYS.map(key => [
        key,
        {
          key,
          available: false,
          reason: "disabled_by_flag",
          checks: {
            flagEnabled: false,
            implemented: true,
            configured: true,
            planEligible: true,
            providerHealth: "unknown",
          },
        },
      ])
    );

    expect(
      clinicCapabilitiesSchema.parse({
        clinicId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        environment: "local",
        plan: { key: "professional", status: "active" },
        capabilities,
      }).capabilities
    ).toEqual(capabilities);
  });

  it("rejects a missing capability instead of allowing a client default", () => {
    expect(() =>
      clinicCapabilitiesSchema.parse({
        clinicId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        environment: "local",
        plan: { key: null, status: null },
        capabilities: {},
      })
    ).toThrow();
  });
});
