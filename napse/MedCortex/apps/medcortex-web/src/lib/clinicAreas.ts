import {
  Apple,
  Brain,
  Dumbbell,
  Smile,
  Sparkles,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import {
  CLINIC_SPECIALTIES_BY_AREA,
  normalizeClinicAreaId,
  type ClinicAreaId,
} from "cortexos-contracts/clinic-areas";

export type AreaId = ClinicAreaId;

export type ClinicArea = {
  id: AreaId;
  title: string;
  description: string;
  Icon: LucideIcon;
  specialties: string[];
};

export const CLINIC_AREAS: ClinicArea[] = [
  {
    id: "medicina",
    title: "Medicina",
    description: "Atendimento clínico geral ou especializado com foco em diagnósticos precisos.",
    Icon: Stethoscope,
    specialties: [...CLINIC_SPECIALTIES_BY_AREA.medicina],
  },
  {
    id: "nutricao",
    title: "Nutrição",
    description: "Gestão de planos alimentares, metas e acompanhamento nutricional detalhado.",
    Icon: Apple,
    specialties: [...CLINIC_SPECIALTIES_BY_AREA.nutricao],
  },
  {
    id: "psicologia",
    title: "Psicologia",
    description: "Foco em acolhimento, sigilo absoluto e agendamentos de sessões recorrentes.",
    Icon: Brain,
    specialties: [...CLINIC_SPECIALTIES_BY_AREA.psicologia],
  },
  {
    id: "odontologia",
    title: "Odontologia",
    description: "Gestão de procedimentos odontológicos e retornos preventivos.",
    Icon: Smile,
    specialties: [...CLINIC_SPECIALTIES_BY_AREA.odontologia],
  },
  {
    id: "fisioterapia",
    title: "Fisioterapia",
    description: "Recuperação física, reabilitação motora e acompanhamento de sessões.",
    Icon: Dumbbell,
    specialties: [...CLINIC_SPECIALTIES_BY_AREA.fisioterapia],
  },
  {
    id: "estetica",
    title: "Estética",
    description: "Tratamentos personalizados, harmonização e cuidados avançados com a pele.",
    Icon: Sparkles,
    specialties: [...CLINIC_SPECIALTIES_BY_AREA.estetica],
  },
];

export function getClinicAreaById(areaId: string | null | undefined) {
  const canonicalAreaId = normalizeClinicAreaId(areaId);
  return CLINIC_AREAS.find((area) => area.id === canonicalAreaId) || null;
}

export function getClinicAreaTitle(areaId: string | null | undefined) {
  return getClinicAreaById(areaId)?.title || "";
}

export function getClinicSpecialtiesByArea(areaId: string | null | undefined) {
  return getClinicAreaById(areaId)?.specialties || [];
}
