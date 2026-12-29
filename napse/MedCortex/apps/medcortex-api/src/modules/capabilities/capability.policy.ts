import type {
  CapabilityKey,
  CapabilityProviderHealth,
  CapabilityState,
} from "cortexos-contracts/capabilities";

export type CapabilityChecks = {
  flagEnabled: boolean;
  implemented: boolean;
  configured: boolean;
  planEligible: boolean;
  providerHealth: CapabilityProviderHealth;
};

export function resolveCapabilityState(
  key: CapabilityKey,
  checks: CapabilityChecks
): CapabilityState {
  if (!checks.flagEnabled) {
    return { key, available: false, reason: "disabled_by_flag", checks };
  }
  if (!checks.implemented) {
    return { key, available: false, reason: "not_implemented", checks };
  }
  if (!checks.configured) {
    return { key, available: false, reason: "not_configured", checks };
  }
  if (!checks.planEligible) {
    return { key, available: false, reason: "plan_restricted", checks };
  }
  if (checks.providerHealth === "unhealthy") {
    return { key, available: false, reason: "provider_unhealthy", checks };
  }

  return { key, available: true, reason: "enabled", checks };
}
