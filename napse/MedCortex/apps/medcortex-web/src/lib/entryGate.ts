import { getClinic, listMyClinics } from "@/lib/clinicOperationsApi";
import {
  normalizeOnboardingStep,
  ONBOARDING_FIRST_STEP,
  ONBOARDING_LAST_STEP,
  ONBOARDING_STATE_VERSION,
} from "cortexos-contracts/onboarding";

type ClinicProgressRow = {
  id: string;
  onboarding_version?: number | null;
  onboarding_step: number | null;
  onboarding_completed_at: string | null;
};

function readLocalClinicId() {
  if (typeof window === "undefined") return "";
  try {
    return String(window.localStorage.getItem("cc_clinic_id") || "").trim();
  } catch {
    return "";
  }
}

function writeLocalClinicId(id: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem("cc_clinic_id", id);
  } catch {
    // ignore
  }
}

export type EntryDecision = {
  clinicId: string | null;
  onboardingDone: boolean;
  onboardingStep: number;
  target: string;
};

export async function resolveUserEntry(_userId: string): Promise<EntryDecision> {
  const loadClinic = async (cid: string) => {
    try {
      return { clinic: (await getClinic(cid)) as ClinicProgressRow, error: null };
    } catch (error) {
      return { clinic: null, error };
    }
  };

  // Prefer a stable clinic id (resume + less queries), fallback to the user's active membership.
  // If the user belongs to multiple clinics, prefer the owner membership; otherwise use the newest one.
  let clinicId = readLocalClinicId();
  let clinic: ClinicProgressRow | null = null;

  if (clinicId) {
    const res = await loadClinic(clinicId);
    if (!res.error && res.clinic?.id) {
      clinic = res.clinic;
    } else {
      clinicId = "";
    }
  }

  if (!clinicId) {
    const memberships = await listMyClinics();

    const preferredMembership =
      memberships.find((row) => String(row?.role || "").trim().toLowerCase() === "owner") ||
      memberships[0] ||
      null;

    clinicId = String((preferredMembership as any)?.clinic_id || (preferredMembership as any)?.id || "").trim();
    if (!clinicId) {
      return {
        clinicId: null,
        onboardingDone: false,
        onboardingStep: ONBOARDING_FIRST_STEP,
        target: `/onboarding/${ONBOARDING_FIRST_STEP}`,
      };
    }

    const res = await loadClinic(clinicId);
    if (res.error) throw res.error;
    clinic = res.clinic;
  }

  if (!clinic?.id) {
    return {
      clinicId: null,
      onboardingDone: false,
      onboardingStep: ONBOARDING_FIRST_STEP,
      target: `/onboarding/${ONBOARDING_FIRST_STEP}`,
    };
  }

  writeLocalClinicId(clinic.id);

  const stateVersion = Number(
    clinic.onboarding_version ?? ONBOARDING_STATE_VERSION
  );
  if (stateVersion !== ONBOARDING_STATE_VERSION) {
    throw new Error(
      "A versão do onboarding não é compatível com este aplicativo."
    );
  }

  const done = Boolean(clinic.onboarding_completed_at);
  if (done) {
    return {
      clinicId: clinic.id,
      onboardingDone: true,
      onboardingStep: ONBOARDING_LAST_STEP,
      target: "/dashboard",
    };
  }

  const step = normalizeOnboardingStep(clinic.onboarding_step);

  return {
    clinicId: clinic.id,
    onboardingDone: false,
    onboardingStep: step,
    target: `/onboarding/${step}`,
  };
}
