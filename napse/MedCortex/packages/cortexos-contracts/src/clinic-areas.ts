export const CLINIC_AREA_IDS = [
  "medicina",
  "nutricao",
  "psicologia",
  "odontologia",
  "fisioterapia",
  "estetica",
] as const;

export type ClinicAreaId = (typeof CLINIC_AREA_IDS)[number];

export const CLINIC_SPECIALTIES_BY_AREA: Readonly<
  Record<ClinicAreaId, readonly string[]>
> = {
  medicina: [
    "Clínica Geral",
    "Cardiologia",
    "Dermatologia",
    "Ortopedia",
    "Pediatria",
    "Ginecologia",
  ],
  nutricao: [
    "Clínica",
    "Esportiva",
    "Funcional",
    "Materno-Infantil",
    "Comportamental",
    "Oncológica",
    "Vegetariana/Vegana",
    "Hospitalar",
  ],
  psicologia: [
    "TCC",
    "Psicanálise",
    "Infantil",
    "Casal",
    "Ansiedade",
    "Depressão",
  ],
  odontologia: [
    "Ortodontia",
    "Implantodontia",
    "Endodontia",
    "Odontopediatria",
    "Estética Dental",
  ],
  fisioterapia: [
    "Ortopédica",
    "Neurológica",
    "Respiratória",
    "Esportiva",
    "Pilates",
  ],
  estetica: [
    "Facial",
    "Corporal",
    "Toxina Botulínica",
    "Preenchimento",
    "Laser",
    "Capilar",
  ],
};

function lookupKey(value: string | null | undefined) {
  return String(value || "")
    .trim()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

const AREA_ALIASES: Readonly<Record<string, ClinicAreaId>> = {
  medicina: "medicina",
  medicine: "medicina",
  medical: "medicina",
  medico: "medicina",
  clinica_geral: "medicina",
  dermatologia: "medicina",
  nutricao: "nutricao",
  nutrition: "nutricao",
  nutritionist: "nutricao",
  psicologia: "psicologia",
  psychology: "psicologia",
  psychologist: "psicologia",
  odontologia: "odontologia",
  dentistry: "odontologia",
  dental: "odontologia",
  fisioterapia: "fisioterapia",
  physiotherapy: "fisioterapia",
  physical_therapy: "fisioterapia",
  estetica: "estetica",
  aesthetics: "estetica",
  aesthetic: "estetica",
};

const LEGACY_AREA_SPECIALTIES: Readonly<Record<string, string>> = {
  clinica_geral: "Clínica Geral",
  dermatologia: "Dermatologia",
};

export function normalizeClinicAreaId(
  value: string | null | undefined
): ClinicAreaId | null {
  return AREA_ALIASES[lookupKey(value)] || null;
}

export function normalizeClinicSpecialties({
  areaId,
  specialties,
  legacyAreaId,
}: {
  readonly areaId: ClinicAreaId | null;
  readonly specialties: readonly unknown[] | null | undefined;
  readonly legacyAreaId?: string | null;
}) {
  const canonical = new Map<string, string>();
  if (areaId) {
    for (const specialty of CLINIC_SPECIALTIES_BY_AREA[areaId]) {
      canonical.set(lookupKey(specialty), specialty);
    }
  }

  const inferred = LEGACY_AREA_SPECIALTIES[lookupKey(legacyAreaId)];
  const values = [...(specialties || []), ...(inferred ? [inferred] : [])];
  const normalized = new Map<string, string>();

  for (const value of values) {
    if (typeof value !== "string") continue;
    const trimmed = value.trim();
    const key = lookupKey(trimmed);
    if (!key || normalized.has(key)) continue;
    normalized.set(key, canonical.get(key) || trimmed);
  }

  return [...normalized.values()];
}
