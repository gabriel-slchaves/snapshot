export type ClinicProfileDraft = {
  address: string;
  city: string;
  name: string;
  phone: string;
  state: string;
};

export type ClinicProfilePatch = {
  address: string | null;
  city: string | null;
  name: string;
  phone: string | null;
  state: string | null;
};

export const EMPTY_CLINIC_PROFILE: ClinicProfileDraft = {
  address: "",
  city: "",
  name: "",
  phone: "",
  state: "",
};

function optionalText(value: string) {
  return value.trim() || null;
}

export function createClinicProfileDraft(
  input: {
    [Key in keyof ClinicProfileDraft]?: string | null;
  }
): ClinicProfileDraft {
  return {
    address: String(input.address || ""),
    city: String(input.city || ""),
    name: String(input.name || ""),
    phone: String(input.phone || ""),
    state: String(input.state || "").toUpperCase(),
  };
}

export function normalizeClinicProfile(
  profile: ClinicProfileDraft
): ClinicProfilePatch {
  return {
    address: optionalText(profile.address),
    city: optionalText(profile.city),
    name: profile.name.trim(),
    phone: optionalText(profile.phone),
    state: optionalText(profile.state)?.toUpperCase() ?? null,
  };
}

export function validateClinicProfile(profile: ClinicProfileDraft) {
  const normalized = normalizeClinicProfile(profile);

  if (normalized.name.length < 2) {
    return "Informe um nome de clínica com pelo menos 2 caracteres.";
  }

  const phoneDigits = String(normalized.phone || "").replace(/\D/g, "");
  if (phoneDigits && (phoneDigits.length < 10 || phoneDigits.length > 13)) {
    return "Informe um telefone válido com DDD.";
  }

  if (normalized.state && !/^[A-Z]{2}$/.test(normalized.state)) {
    return "Informe a UF com duas letras.";
  }

  return null;
}
