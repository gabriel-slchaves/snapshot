import {
  clinicCapabilitiesSchema,
  type CapabilityKey,
  type CapabilityState,
  type ClinicCapabilities,
} from "cortexos-contracts/capabilities";
import { getInternalServiceUrl } from "@/lib/internalServiceOrigin";

export async function getClinicCapabilities(
  clinicId: string
): Promise<ClinicCapabilities> {
  const response = await fetch(
    getInternalServiceUrl(
      "clinics",
      `/${encodeURIComponent(clinicId)}/capabilities`
    ),
    { credentials: "include" }
  );
  const payload = await response.json().catch(() => ({}));
  const value = payload?.ok === true ? payload.data : payload;

  if (!response.ok || payload?.ok === false) {
    throw new Error(
      payload?.error?.message ||
        "Não foi possível carregar as capacidades da clínica."
    );
  }

  return clinicCapabilitiesSchema.parse(value);
}

export function isCapabilityAvailable(
  capabilities: ClinicCapabilities["capabilities"] | null | undefined,
  key: CapabilityKey
) {
  return capabilities?.[key]?.available === true;
}

const REASON_LABELS: Record<CapabilityState["reason"], string> = {
  enabled: "Disponível",
  disabled_by_flag: "Indisponível",
  not_implemented: "Planejado",
  not_configured: "Configuração pendente",
  plan_restricted: "Não incluído no plano",
  provider_unhealthy: "Provider indisponível",
};

export function capabilityStatusLabel(
  state: CapabilityState | null | undefined
) {
  return state ? REASON_LABELS[state.reason] : "Indisponível";
}
