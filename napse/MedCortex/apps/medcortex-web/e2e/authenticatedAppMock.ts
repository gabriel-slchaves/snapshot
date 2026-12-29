import type { Page, Route } from "@playwright/test";

export const CLINIC_ID = "11111111-1111-4111-8111-111111111111";
export const USER_ID = "22222222-2222-4222-8222-222222222222";
export const PATIENT_ID = "55555555-5555-4555-8555-555555555555";
export const SERVICE_ID = "66666666-6666-4666-8666-666666666666";
export const PROFESSIONAL_ID = "33333333-3333-4333-8333-333333333333";
export const CREATED_SERVICE_ID = "88888888-8888-4888-8888-888888888888";

const CAPABILITY_KEYS = [
  "whatsapp_evolution",
  "whatsapp_meta",
  "ai_agent",
  "chat",
  "finance",
  "google_oauth",
  "google_calendar_sync",
  "subscription_billing",
] as const;

type AppTheme = "light" | "dark" | "forest" | "emerald";
type CapabilityKey = (typeof CAPABILITY_KEYS)[number];

type MockAuthenticatedAppOptions = {
  initialTheme?: AppTheme;
  availableCapabilities?: readonly CapabilityKey[];
  clinicOperationsScenario?: "empty" | "populated" | "error";
  dashboardResponseDelayMs?: number;
  onboardingState?: {
    step: number;
    completedAt: string | null;
  };
  onboardingClinicGetFailures?: number;
  onboardingTransitionDelayMs?: number;
  onboardingTransitionFailures?: number;
  billingSubscriptionConfigured?: boolean;
};

function envelope(data: unknown) {
  return { ok: true, data };
}

async function respond(route: Route, data: unknown, status = 200) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(data),
  });
}

function buildCapabilities(availableCapabilities: readonly CapabilityKey[]) {
  const availableKeys = new Set(availableCapabilities);
  const capabilities = Object.fromEntries(
    CAPABILITY_KEYS.map(key => {
      const available = availableKeys.has(key);
      return [
        key,
        {
          key,
          available,
          reason: available ? "enabled" : "not_implemented",
          checks: {
            flagEnabled: true,
            implemented: available,
            configured: available,
            planEligible: true,
            providerHealth: "not_applicable",
          },
        },
      ];
    })
  );

  return {
    clinicId: CLINIC_ID,
    environment: "local",
    plan: { key: "essential", status: "active" },
    capabilities,
  };
}

const clinic = {
  id: CLINIC_ID,
  name: "Clínica MedCortex",
  phone: "(11) 3333-4444",
  address: "Rua das Flores, 10",
  city: "São Paulo",
  state: "SP",
  desired_plan: "essencial",
  timezone: "America/Sao_Paulo",
  slug: "clinica-medcortex",
  onboarding_step: 8,
  onboarding_version: 1,
  onboarding_completed_at: "2026-07-01T12:00:00.000Z",
  operation_days: ["mon", "tue", "wed", "thu", "fri"],
  operation_hours: {
    mon: { enabled: true, start: "08:00", end: "18:00" },
    tue: { enabled: true, start: "08:00", end: "18:00" },
    wed: { enabled: true, start: "08:00", end: "18:00" },
    thu: { enabled: true, start: "08:00", end: "18:00" },
    fri: { enabled: true, start: "08:00", end: "18:00" },
  },
  shift_morning_start: null,
  shift_morning_end: null,
  shift_afternoon_enabled: false,
  shift_afternoon_start: null,
  shift_afternoon_end: null,
};

const team = {
  permissions: { isOwner: true, canManage: true },
  plan: {
    name: "Essencial",
    maxDoctors: 1,
    maxSecretaries: 1,
    usedDoctors: 1,
    usedSecretaries: 0,
    remainingDoctors: 0,
    remainingSecretaries: 1,
  },
  members: [
    {
      id: "33333333-3333-4333-8333-333333333333",
      userId: USER_ID,
      fullName: "Dra. Marina Costa",
      email: "marina@example.test",
      avatarUrl: null,
      accessLevel: "owner",
      memberKind: "doctor",
      areaId: "medicine",
      specialties: ["Clinica geral"],
      licenseCode: "CRM 00000",
      accountStatus: "active",
      createdAt: "2026-07-01T12:00:00.000Z",
      isAdmin: true,
      isOwner: true,
    },
  ],
};

export async function mockAuthenticatedApp(
  page: Page,
  {
    initialTheme = "light",
    availableCapabilities = ["ai_agent"],
    clinicOperationsScenario = "empty",
    dashboardResponseDelayMs = 0,
    onboardingState,
    onboardingClinicGetFailures = 0,
    onboardingTransitionDelayMs = 0,
    onboardingTransitionFailures = 0,
    billingSubscriptionConfigured = true,
  }: MockAuthenticatedAppOptions = {}
) {
  const unexpectedRequests: string[] = [];
  const pageErrors: string[] = [];
  const clinicPatchRequests: Array<Record<string, unknown>> = [];
  const appointmentPostRequests: Array<Record<string, unknown>> = [];
  const servicePostRequests: Array<Record<string, unknown>> = [];
  const servicePatchRequests: Array<Record<string, unknown>> = [];
  const serviceDeleteRequests: string[] = [];
  const onboardingTransitionRequests: Array<Record<string, unknown>> = [];
  let clinicGetRequests = 0;
  let remainingOnboardingClinicGetFailures = onboardingClinicGetFailures;
  let remainingOnboardingTransitionFailures = onboardingTransitionFailures;
  let clinicState: Record<string, unknown> & {
    onboarding_step: number;
    onboarding_completed_at: string | null;
  } = {
    ...clinic,
    onboarding_step: onboardingState?.step ?? clinic.onboarding_step,
    onboarding_completed_at:
      onboardingState === undefined
        ? clinic.onboarding_completed_at
        : onboardingState.completedAt,
  };
  let whatsAppConnection: Record<string, unknown> | null = null;
  const appointments: Array<Record<string, unknown>> = [];
  const services: Array<Record<string, unknown>> =
    clinicOperationsScenario === "populated"
      ? [
          {
            id: SERVICE_ID,
            clinic_id: CLINIC_ID,
            name: "Consulta inicial",
            duration_minutes: 30,
            mode: "in_person",
            price_brl: 250,
            linked_appointments_count: 2,
            created_at: "2026-07-01T12:00:00.000Z",
            deleted_at: null,
          },
        ]
      : [];

  page.on("pageerror", error => pageErrors.push(error.message));

  await page.clock.setFixedTime(new Date("2026-07-26T12:00:00.000-03:00"));
  await page.addInitScript(
    ({ clinicId, theme, userId }) => {
      window.localStorage.setItem("cc_clinic_id", clinicId);
      if (!window.localStorage.getItem("cc_theme")) {
        window.localStorage.setItem("cc_theme", theme);
      }
      if (!window.localStorage.getItem(`cc_user_theme:${userId}`)) {
        window.localStorage.setItem(`cc_user_theme:${userId}`, theme);
      }
    },
    { clinicId: CLINIC_ID, theme: initialTheme, userId: USER_ID }
  );

  await page.route("**/api/**", async route => {
    const request = route.request();
    const { pathname } = new URL(request.url());

    if (pathname === "/api/auth/session") {
      await respond(
        route,
        envelope({
          user: {
            id: USER_ID,
            email: "marina@example.test",
            fullName: "Dra. Marina Costa",
            avatarUrl: null,
          },
          memberships: [{ clinicId: CLINIC_ID, role: "owner", isAdmin: true }],
          expiresAt: "2026-07-27T12:00:00.000Z",
        })
      );
      return;
    }

    if (pathname === `/api/clinics/${CLINIC_ID}/capabilities`) {
      await respond(route, envelope(buildCapabilities(availableCapabilities)));
      return;
    }

    if (
      pathname === "/api/whatsapp/connections/status" &&
      request.method() === "GET"
    ) {
      if (!whatsAppConnection) {
        await respond(
          route,
          { ok: false, error: { message: "Conexão não encontrada." } },
          404
        );
        return;
      }

      await respond(route, envelope(whatsAppConnection));
      return;
    }

    if (
      pathname === "/api/whatsapp/connections/onboarding/session" &&
      request.method() === "POST"
    ) {
      whatsAppConnection = {
        connectionId: "99999999-9999-4999-8999-999999999999",
        clinicId: CLINIC_ID,
        provider: "evolution_api",
        operationalStatus: "onboarding",
        onboardingStatus: "qr_code_pending",
        verificationStatus: "pending",
        webhookStatus: "subscribed",
        businessAccountId: null,
        wabaId: null,
        phoneNumberId: null,
        displayPhoneNumber: null,
        verifiedName: null,
        lastError: null,
        actionRequiredReason: null,
        lastEvent: null,
      };
      await respond(
        route,
        envelope({
          provider: "evolution_api",
          connection: whatsAppConnection,
          state: "state-evolution-e2e",
          redirectUri: null,
          launchUrl: null,
          appId: null,
          configId: null,
          evolution: {
            instanceName: `medcortex-${CLINIC_ID}`,
            qrCode:
              "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z7S8AAAAASUVORK5CYII=",
            pairingCode: "1234-5678",
          },
        })
      );
      return;
    }

    if (
      pathname === "/api/whatsapp/connections/onboarding/complete" &&
      request.method() === "POST"
    ) {
      await respond(route, envelope(whatsAppConnection));
      return;
    }

    if (
      pathname === `/api/clinics/${CLINIC_ID}` &&
      request.method() === "PATCH"
    ) {
      const patch = (request.postDataJSON() || {}) as Record<string, unknown>;
      clinicPatchRequests.push(patch);
      clinicState = { ...clinicState, ...patch };
      await respond(route, envelope(clinicState));
      return;
    }

    if (
      pathname === `/api/clinics/${CLINIC_ID}/onboarding/transitions` &&
      request.method() === "POST"
    ) {
      const input = (request.postDataJSON() || {}) as Record<string, unknown>;
      onboardingTransitionRequests.push(input);

      if (onboardingTransitionDelayMs > 0) {
        await new Promise(resolve =>
          setTimeout(resolve, onboardingTransitionDelayMs)
        );
      }

      if (remainingOnboardingTransitionFailures > 0) {
        remainingOnboardingTransitionFailures -= 1;
        await respond(
          route,
          {
            ok: false,
            error: { message: "Não foi possível salvar a etapa." },
          },
          500
        );
        return;
      }

      const previousStep = clinicState.onboarding_step;
      const previousCompletedAt = clinicState.onboarding_completed_at;
      const requestedStep = Number(input.toStep);
      const nextStep = Math.max(previousStep, requestedStep);
      const shouldComplete = input.complete === true;
      const completedAt = shouldComplete
        ? (previousCompletedAt ?? "2026-07-26T15:00:00.000Z")
        : previousCompletedAt;

      clinicState = {
        ...clinicState,
        onboarding_step: nextStep,
        onboarding_completed_at: completedAt,
      };
      await respond(
        route,
        envelope({
          version: 1,
          step: nextStep,
          completedAt,
          changed:
            nextStep !== previousStep || completedAt !== previousCompletedAt,
        })
      );
      return;
    }

    if (pathname === `/api/clinics/${CLINIC_ID}`) {
      clinicGetRequests += 1;
      if (remainingOnboardingClinicGetFailures > 0) {
        remainingOnboardingClinicGetFailures -= 1;
        await respond(
          route,
          {
            ok: false,
            error: { message: "Não foi possível carregar a clínica." },
          },
          500
        );
        return;
      }
      await respond(route, envelope(clinicState));
      return;
    }

    if (pathname === "/api/clinics" || pathname === "/api/clinics/") {
      await respond(route, envelope([{ clinic_id: CLINIC_ID, role: "owner" }]));
      return;
    }

    if (pathname === `/api/team/clinics/${CLINIC_ID}/members`) {
      await respond(route, envelope(team));
      return;
    }

    if (pathname === `/api/team/clinics/${CLINIC_ID}/plans`) {
      await respond(
        route,
        envelope({
          currentPlanName: "essencial",
          plans: [
            {
              id: "essencial",
              name: "essencial",
              price_brl: 397,
              max_doctors: 1,
              max_secretaries: 1,
              max_patients: 500,
            },
          ],
        })
      );
      return;
    }

    if (pathname === `/api/team/billing/clinics/${CLINIC_ID}/subscription`) {
      await respond(
        route,
        envelope({
          subscription: billingSubscriptionConfigured
            ? {
                id: "44444444-4444-4444-8444-444444444444",
                providerSubscriptionId: "sub_test_4444",
                status: "active",
                desiredPlanKey: "essencial",
                trialEndsAt: null,
                nextDueDate: "2026-08-26",
              }
            : null,
          entitlements: billingSubscriptionConfigured
            ? {
                clinicId: CLINIC_ID,
                planKey: "essencial",
                subscriptionId: "44444444-4444-4444-8444-444444444444",
                status: "active",
                maxDoctors: 1,
                maxSecretaries: 1,
                maxPatients: 500,
              }
            : null,
          customer: null,
          paymentMethodSummary: billingSubscriptionConfigured
            ? {
                type: "credit_card",
                cardBrand: "visa",
                cardLast4: "4242",
                updatedAt: "2026-07-20T12:00:00.000Z",
              }
            : null,
          trial: billingSubscriptionConfigured
            ? {
                startsAt: null,
                endsAt: null,
                nextChargeAt: "2026-08-26",
                status: "not_applicable",
              }
            : {
                startsAt: null,
                endsAt: null,
                nextChargeAt: null,
                status: "not_started",
              },
        })
      );
      return;
    }

    if (pathname === `/api/team/billing/clinics/${CLINIC_ID}/payments`) {
      await respond(route, envelope({ payments: [] }));
      return;
    }

    if (pathname === `/api/clinics/${CLINIC_ID}/patients`) {
      if (dashboardResponseDelayMs > 0) {
        await new Promise(resolve =>
          setTimeout(resolve, dashboardResponseDelayMs)
        );
      }
      if (clinicOperationsScenario === "error") {
        await respond(
          route,
          {
            ok: false,
            error: { message: "Não foi possível carregar os pacientes." },
          },
          500
        );
        return;
      }
      await respond(
        route,
        envelope(
          clinicOperationsScenario === "populated"
            ? [
                {
                  id: PATIENT_ID,
                  clinic_id: CLINIC_ID,
                  full_name: "Ana Souza",
                  phone: "(11) 99999-1111",
                  birth_date: "1992-07-29",
                  created_at: "2026-07-01T12:00:00.000Z",
                },
              ]
            : []
        )
      );
      return;
    }

    if (pathname === `/api/clinics/${CLINIC_ID}/services`) {
      if (request.method() === "POST") {
        const input = (request.postDataJSON() || {}) as Record<string, unknown>;
        servicePostRequests.push(input);
        const created = {
          id: CREATED_SERVICE_ID,
          clinic_id: CLINIC_ID,
          ...input,
          linked_appointments_count: 0,
          created_at: new Date().toISOString(),
          deleted_at: null,
        };
        services.push(created);
        await respond(route, envelope(created), 201);
        return;
      }

      await respond(route, envelope(services));
      return;
    }

    if (pathname === `/api/clinics/${CLINIC_ID}/professionals`) {
      await respond(
        route,
        envelope([
          {
            id: PROFESSIONAL_ID,
            name: "Dra. Marina Costa",
            role: "owner",
          },
        ])
      );
      return;
    }

    const serviceResourcePrefix = `/api/clinics/${CLINIC_ID}/services/`;
    if (pathname.startsWith(serviceResourcePrefix)) {
      const serviceId = pathname.slice(serviceResourcePrefix.length);
      const serviceIndex = services.findIndex(row => row.id === serviceId);
      if (serviceIndex < 0) {
        await respond(
          route,
          { ok: false, error: { message: "Serviço não encontrado." } },
          404
        );
        return;
      }

      if (request.method() === "PATCH") {
        const patch = (request.postDataJSON() || {}) as Record<string, unknown>;
        servicePatchRequests.push({ id: serviceId, ...patch });
        services[serviceIndex] = { ...services[serviceIndex], ...patch };
        await respond(route, envelope(services[serviceIndex]));
        return;
      }

      if (request.method() === "DELETE") {
        serviceDeleteRequests.push(serviceId);
        const linkedAppointments = Number(
          services[serviceIndex].linked_appointments_count || 0
        );
        services.splice(serviceIndex, 1);
        await respond(route, envelope({ deleted: true, linkedAppointments }));
        return;
      }

      await respond(
        route,
        { ok: false, error: { message: "Método não suportado." } },
        405
      );
      return;
    }

    if (pathname === `/api/clinics/${CLINIC_ID}/appointments`) {
      if (request.method() === "POST") {
        const input = (request.postDataJSON() || {}) as Record<string, unknown>;
        appointmentPostRequests.push(input);
        const created = {
          id: "77777777-7777-4777-8777-777777777777",
          clinic_id: CLINIC_ID,
          patient_id: input.patient_id ?? null,
          patient_name: input.patient_name ?? null,
          professional_member_id: input.professional_member_id ?? null,
          service_id: input.service_id ?? null,
          service_name: input.service_name ?? null,
          starts_at: input.starts_at,
          ends_at: input.ends_at ?? null,
          status: input.status ?? "scheduled",
          notes: input.notes ?? null,
          updated_at: input.updated_at ?? new Date().toISOString(),
        };
        appointments.push(created);
        await respond(route, envelope(created), 201);
        return;
      }

      await respond(route, envelope(appointments));
      return;
    }

    if (pathname === `/api/clinics/${CLINIC_ID}/notifications`) {
      await respond(route, envelope([]));
      return;
    }

    unexpectedRequests.push(`${request.method()} ${pathname}`);
    await respond(
      route,
      { ok: false, error: { message: "Unexpected E2E request" } },
      501
    );
  });

  return {
    appointmentPostRequests,
    get clinicGetRequests() {
      return clinicGetRequests;
    },
    clinicPatchRequests,
    onboardingTransitionRequests,
    pageErrors,
    serviceDeleteRequests,
    servicePatchRequests,
    servicePostRequests,
    unexpectedRequests,
  };
}
