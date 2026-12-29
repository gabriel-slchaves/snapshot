export const dashboardQueryKeys = {
  all: () => ["dashboard"] as const,
  clinic: (clinicId: string) => ["dashboard", "clinic", clinicId] as const,
  services: (clinicId: string) =>
    ["dashboard", "services", clinicId] as const,
  team: (clinicId: string) => ["dashboard", "team", clinicId] as const,
  birthdays: (clinicId: string) =>
    ["dashboard", "birthdays", clinicId] as const,
  appointmentsWeek: (clinicId: string, weekStartIso: string) =>
    ["dashboard", "appointmentsWeek", clinicId, weekStartIso] as const,
  appointmentsPast: (clinicId: string, todayIso: string) =>
    ["dashboard", "appointmentsPast", clinicId, todayIso] as const,
  appointmentsTomorrow: (clinicId: string, tomorrowStartIso: string) =>
    [
      "dashboard",
      "appointmentsTomorrow",
      clinicId,
      tomorrowStartIso,
    ] as const,
  metrics: (clinicId: string, monthAnchorIso: string) =>
    ["dashboard", "metrics", clinicId, monthAnchorIso] as const,
  cancellationsLost: (clinicId: string, todayIso: string) =>
    ["dashboard", "cancellationsLost", clinicId, todayIso] as const,
};
