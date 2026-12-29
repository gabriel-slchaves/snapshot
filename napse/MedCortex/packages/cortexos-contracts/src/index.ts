export {
  NOMES_EVENTOS_MEDCORTEX,
  criarEvento,
  esquemaEventoVertical,
  validarEvento,
  type AmbienteExecucao,
  type EventoVertical,
  type MarcaVertical,
  type NomeEventoMedCortex,
} from "./evento.js";

export {
  CAPABILITY_KEYS,
  capabilityKeySchema,
  capabilityProviderHealthSchema,
  capabilityReasonSchema,
  capabilityStateSchema,
  clinicCapabilitiesSchema,
  type CapabilityKey,
  type CapabilityProviderHealth,
  type CapabilityReason,
  type CapabilityState,
  type ClinicCapabilities,
} from "./capabilities.js";

export {
  CLINIC_AREA_IDS,
  CLINIC_SPECIALTIES_BY_AREA,
  normalizeClinicAreaId,
  normalizeClinicSpecialties,
  type ClinicAreaId,
} from "./clinic-areas.js";

export {
  normalizeOnboardingStep,
  ONBOARDING_FIRST_STEP,
  ONBOARDING_LAST_STEP,
  ONBOARDING_STATE_VERSION,
  ONBOARDING_STEPS,
  onboardingStateSchema,
  onboardingStepSchema,
  type OnboardingState,
  type OnboardingStep,
} from "./onboarding.js";
