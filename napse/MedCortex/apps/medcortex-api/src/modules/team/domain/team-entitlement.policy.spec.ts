import { describe, expect, it } from "vitest";
import { evaluateTeamSeatChange } from "./team-entitlement.policy.js";

const limits = { maxDoctors: 2, maxSecretaries: 1 };

describe("team entitlement policy", () => {
  it("allows a seat when the active usage is below the plan limit", () => {
    expect(
      evaluateTeamSeatChange({
        limits,
        usage: { usedDoctors: 1, usedSecretaries: 1 },
        requestedKind: "doctor",
      })
    ).toEqual({ allowed: true });
  });

  it("rejects a new member when the requested seat limit was reached", () => {
    expect(
      evaluateTeamSeatChange({
        limits,
        usage: { usedDoctors: 2, usedSecretaries: 0 },
        requestedKind: "doctor",
      })
    ).toEqual({ allowed: false, reason: "doctor_limit_reached" });
  });

  it("allows editing a member without consuming another seat", () => {
    expect(
      evaluateTeamSeatChange({
        limits: null,
        usage: { usedDoctors: 3, usedSecretaries: 1 },
        currentKind: "doctor",
        requestedKind: "doctor",
      })
    ).toEqual({ allowed: true });
  });

  it("requires an entitlement for a new seat or role change", () => {
    expect(
      evaluateTeamSeatChange({
        limits: null,
        usage: { usedDoctors: 0, usedSecretaries: 0 },
        currentKind: "doctor",
        requestedKind: "secretary",
      })
    ).toEqual({ allowed: false, reason: "entitlement_unavailable" });
  });

  it("supports explicitly unlimited plan seats", () => {
    expect(
      evaluateTeamSeatChange({
        limits: { maxDoctors: -1, maxSecretaries: -1 },
        usage: { usedDoctors: 500, usedSecretaries: 500 },
        requestedKind: "secretary",
      })
    ).toEqual({ allowed: true });
  });
});
