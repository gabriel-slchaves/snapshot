export type AppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "completed"
  | "canceled";

export type SchedulingValidation =
  | { valid: true }
  | { valid: false; reason: string };

export const BLOCKING_APPOINTMENT_STATUSES: ReadonlySet<AppointmentStatus> =
  new Set(["scheduled", "confirmed"]);

const TERMINAL_APPOINTMENT_STATUSES: ReadonlySet<AppointmentStatus> = new Set([
  "completed",
  "canceled",
]);

const ALLOWED_STATUS_TRANSITIONS: Record<
  AppointmentStatus,
  ReadonlySet<AppointmentStatus>
> = {
  scheduled: new Set(["confirmed", "completed", "canceled"]),
  confirmed: new Set(["completed", "canceled"]),
  completed: new Set(),
  canceled: new Set(),
};

export function isTerminalAppointmentStatus(status: AppointmentStatus) {
  return TERMINAL_APPOINTMENT_STATUSES.has(status);
}

export function validateStatusTransition(
  current: AppointmentStatus,
  next: AppointmentStatus
): SchedulingValidation {
  if (
    !Object.prototype.hasOwnProperty.call(
      ALLOWED_STATUS_TRANSITIONS,
      current
    ) ||
    !Object.prototype.hasOwnProperty.call(ALLOWED_STATUS_TRANSITIONS, next)
  ) {
    return { valid: false, reason: "Status de agendamento inválido." };
  }
  if (current === next) return { valid: true };
  if (
    isTerminalAppointmentStatus(current) ||
    !ALLOWED_STATUS_TRANSITIONS[current].has(next)
  ) {
    return {
      valid: false,
      reason: `A transição de "${current}" para "${next}" não é permitida.`,
    };
  }
  return { valid: true };
}

export function isValidIanaTimezone(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone: value }).format(new Date(0));
    return true;
  } catch {
    return false;
  }
}

function zonedParts(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  return Object.fromEntries(
    parts
      .filter(part => part.type !== "literal")
      .map(part => [part.type, part.value])
  );
}

export function validateAppointmentInterval(
  startsAt: Date,
  endsAt: Date,
  timezone: string
): SchedulingValidation {
  if (
    !Number.isFinite(startsAt.getTime()) ||
    !Number.isFinite(endsAt.getTime())
  ) {
    return { valid: false, reason: "Data ou hora inválida." };
  }
  if (!isValidIanaTimezone(timezone)) {
    return {
      valid: false,
      reason: "O fuso horário configurado para a clínica é inválido.",
    };
  }

  const durationMs = endsAt.getTime() - startsAt.getTime();
  if (durationMs <= 0) {
    return {
      valid: false,
      reason: "O término deve ocorrer depois do início.",
    };
  }
  if (durationMs < 5 * 60_000 || durationMs > 600 * 60_000) {
    return {
      valid: false,
      reason: "A duração deve estar entre 5 e 600 minutos.",
    };
  }

  const start = zonedParts(startsAt, timezone);
  const end = zonedParts(endsAt, timezone);
  if (
    start.year !== end.year ||
    start.month !== end.month ||
    start.day !== end.day
  ) {
    return {
      valid: false,
      reason: "O agendamento deve iniciar e terminar no mesmo dia.",
    };
  }
  return { valid: true };
}

export function validateServiceDuration(
  startsAt: Date,
  endsAt: Date,
  durationMinutes: number
): SchedulingValidation {
  if (
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 5 ||
    durationMinutes > 600 ||
    !Number.isFinite(startsAt.getTime()) ||
    !Number.isFinite(endsAt.getTime())
  ) {
    return { valid: false, reason: "A duração do serviço é inválida." };
  }
  const actualDurationMs = endsAt.getTime() - startsAt.getTime();
  if (actualDurationMs !== durationMinutes * 60_000) {
    return {
      valid: false,
      reason: `O agendamento deve ter exatamente ${durationMinutes} minutos, conforme o serviço selecionado.`,
    };
  }
  return { valid: true };
}

export function validateServiceMode(
  serviceMode: string,
  appointmentType: string
): SchedulingValidation {
  if (serviceMode === appointmentType) return { valid: true };
  return {
    valid: false,
    reason: "O tipo do agendamento não corresponde ao serviço selecionado.",
  };
}

export type DaySchedule = {
  enabled: boolean;
  start: string;
  end: string;
  break_enabled?: boolean;
  break_start?: string;
  break_end?: string;
};

export type OperationHoursMap = Partial<Record<string, DaySchedule>>;

const DAY_KEY_BY_WEEKDAY: Record<string, string> = {
  Sun: "sun",
  Mon: "mon",
  Tue: "tue",
  Wed: "wed",
  Thu: "thu",
  Fri: "fri",
  Sat: "sat",
};

function timeToMinutes(value: unknown) {
  if (typeof value !== "string") return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function validateOperatingHours(
  startsAt: Date,
  endsAt: Date,
  timezone: string,
  operationHours: OperationHoursMap | null | undefined
): SchedulingValidation {
  if (!operationHours || Object.keys(operationHours).length === 0) {
    return {
      valid: false,
      reason:
        "Configure o horário de funcionamento da clínica antes de agendar.",
    };
  }

  const start = zonedParts(startsAt, timezone);
  const end = zonedParts(endsAt, timezone);
  const day = operationHours[DAY_KEY_BY_WEEKDAY[start.weekday]];
  if (!day?.enabled) {
    return { valid: false, reason: "A clínica não atende neste dia." };
  }

  const appointmentStart = timeToMinutes(`${start.hour}:${start.minute}`);
  const appointmentEnd = timeToMinutes(`${end.hour}:${end.minute}`);
  const dayStart = timeToMinutes(day.start);
  const dayEnd = timeToMinutes(day.end);
  if (
    appointmentStart === null ||
    appointmentEnd === null ||
    dayStart === null ||
    dayEnd === null ||
    dayStart >= dayEnd
  ) {
    return {
      valid: false,
      reason:
        "O horário de funcionamento configurado para este dia é inválido.",
    };
  }
  if (appointmentStart < dayStart || appointmentEnd > dayEnd) {
    return {
      valid: false,
      reason: `O agendamento deve ficar entre ${day.start} e ${day.end}.`,
    };
  }

  if (day.break_enabled) {
    const breakStart = timeToMinutes(day.break_start);
    const breakEnd = timeToMinutes(day.break_end);
    if (
      breakStart === null ||
      breakEnd === null ||
      breakStart >= breakEnd ||
      breakStart < dayStart ||
      breakEnd > dayEnd
    ) {
      return {
        valid: false,
        reason: "O intervalo configurado para este dia é inválido.",
      };
    }
    if (appointmentStart < breakEnd && appointmentEnd > breakStart) {
      return {
        valid: false,
        reason: `O agendamento conflita com o intervalo de ${day.break_start} a ${day.break_end}.`,
      };
    }
  }
  return { valid: true };
}

export type ProfessionalCandidate = {
  id: string;
  role: string;
  userStatus: string;
  deleted: boolean;
};

export type ProfessionalPolicy =
  | { kind: "single"; professionalId: string }
  | { kind: "selection-required" }
  | { kind: "unavailable"; reason: string };

export function resolveProfessionalPolicy(
  planKey: string,
  candidates: ProfessionalCandidate[]
): ProfessionalPolicy {
  const eligible = candidates.filter(
    candidate =>
      (candidate.role === "owner" || candidate.role === "doctor") &&
      candidate.userStatus === "active" &&
      !candidate.deleted
  );
  if (!eligible.length) {
    return {
      kind: "unavailable",
      reason: "Nenhum profissional ativo está disponível nesta clínica.",
    };
  }
  const normalizedPlanKey =
    planKey.trim().toLowerCase() === "essential"
      ? "essencial"
      : planKey.trim().toLowerCase();
  if (normalizedPlanKey === "essencial" && eligible.length === 1) {
    return { kind: "single", professionalId: eligible[0].id };
  }
  return { kind: "selection-required" };
}

export type ProfessionalResolution =
  | { valid: true; professionalId: string }
  | { valid: false; reason: string; statusCode: 409 | 422 };

export function resolveAppointmentProfessional(
  providedId: string | null | undefined,
  policy: ProfessionalPolicy,
  candidates: ProfessionalCandidate[]
): ProfessionalResolution {
  if (policy.kind === "unavailable") {
    return { valid: false, reason: policy.reason, statusCode: 422 };
  }
  const professionalId =
    providedId || (policy.kind === "single" ? policy.professionalId : null);
  if (!professionalId) {
    return {
      valid: false,
      reason: "Selecione o profissional responsável pelo agendamento.",
      statusCode: 422,
    };
  }

  const candidate = candidates.find(item => item.id === professionalId);
  if (!candidate) {
    return {
      valid: false,
      reason: "O profissional não pertence a esta clínica.",
      statusCode: 409,
    };
  }
  if (candidate.deleted) {
    return {
      valid: false,
      reason: "O profissional foi removido da clínica.",
      statusCode: 409,
    };
  }
  if (candidate.role !== "owner" && candidate.role !== "doctor") {
    return {
      valid: false,
      reason: "O membro selecionado não pode receber agendamentos.",
      statusCode: 422,
    };
  }
  if (candidate.userStatus !== "active") {
    return {
      valid: false,
      reason: "O profissional selecionado está desabilitado.",
      statusCode: 422,
    };
  }
  return { valid: true, professionalId };
}
