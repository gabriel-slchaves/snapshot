import { z } from "zod";

export const CAPABILITY_KEYS = [
  "whatsapp_evolution",
  "whatsapp_meta",
  "ai_agent",
  "chat",
  "finance",
  "google_oauth",
  "google_calendar_sync",
  "subscription_billing",
] as const;

export const capabilityKeySchema = z.enum(CAPABILITY_KEYS);

export const capabilityReasonSchema = z.enum([
  "enabled",
  "disabled_by_flag",
  "not_implemented",
  "not_configured",
  "plan_restricted",
  "provider_unhealthy",
]);

export const capabilityProviderHealthSchema = z.enum([
  "healthy",
  "unhealthy",
  "unknown",
  "not_applicable",
]);

export const capabilityStateSchema = z.object({
  key: capabilityKeySchema,
  available: z.boolean(),
  reason: capabilityReasonSchema,
  checks: z.object({
    flagEnabled: z.boolean(),
    implemented: z.boolean(),
    configured: z.boolean(),
    planEligible: z.boolean(),
    providerHealth: capabilityProviderHealthSchema,
  }),
});

export const clinicCapabilitiesSchema = z.object({
  clinicId: z.string().uuid(),
  environment: z.enum(["local", "homolog", "production"]),
  plan: z.object({
    key: z.string().nullable(),
    status: z.string().nullable(),
  }),
  capabilities: z.object({
    whatsapp_evolution: capabilityStateSchema,
    whatsapp_meta: capabilityStateSchema,
    ai_agent: capabilityStateSchema,
    chat: capabilityStateSchema,
    finance: capabilityStateSchema,
    google_oauth: capabilityStateSchema,
    google_calendar_sync: capabilityStateSchema,
    subscription_billing: capabilityStateSchema,
  }),
});

export type CapabilityKey = z.infer<typeof capabilityKeySchema>;
export type CapabilityReason = z.infer<typeof capabilityReasonSchema>;
export type CapabilityProviderHealth = z.infer<
  typeof capabilityProviderHealthSchema
>;
export type CapabilityState = z.infer<typeof capabilityStateSchema>;
export type ClinicCapabilities = z.infer<typeof clinicCapabilitiesSchema>;
