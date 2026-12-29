import OperatingHoursEditor from "@/components/clinic/OperatingHoursEditor";
import AppContainer from "@/components/app/AppContainer";
import ClinicProfileSection from "@/components/settings/ClinicProfileSection";
import {
  GoogleCalendarIcon,
  PlugIcon,
  WhatsAppIcon,
} from "@/components/settings/BrandIcons";
import IntegrationCard from "@/components/settings/IntegrationCard";
import SecurityOverview from "@/components/settings/SecurityOverview";
import SubscriptionBento from "@/components/settings/SubscriptionBento";
import TeamManagementCard, {
  type TeamManagementRow,
} from "@/components/settings/TeamManagementCard";
import ThemeSelector from "@/components/settings/ThemeSelector";
import WhatsAppIntegrationModal from "@/components/settings/WhatsAppIntegrationModal";
import { useAuth } from "@/contexts/AuthContext";
import { useClinicWhatsAppConnection } from "@/hooks/useClinicWhatsAppConnection";
import {
  settingsQueryKeys,
  useSettingsPageData,
  type PlanOption,
} from "@/hooks/useSettingsPageData";
import {
  buildOperationHours,
  intervalFitsWithinDay,
  isStartBeforeEnd,
  OPERATING_DAYS as DAYS,
  type DayId,
  type OperationHours,
} from "@/lib/operatingHours";
import { navigateToAppPath } from "@/lib/appOrigin";
import {
  capabilityStatusLabel,
  isCapabilityAvailable,
} from "@/lib/capabilitiesApi";
import {
  createClinicProfileDraft,
  EMPTY_CLINIC_PROFILE,
  normalizeClinicProfile,
  validateClinicProfile,
  type ClinicProfileDraft,
} from "@/lib/clinicProfile";
import { updateClinic } from "@/lib/clinicOperationsApi";
import {
  createClinicTeamMember,
  updateClinicTeamMember,
  type TeamMember,
  type TeamMemberInput,
  type TeamMemberUpdateInput,
  type TeamPlanSummary,
} from "@/lib/teamApi";
import { cn } from "@/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Save } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

function isSchemaMissingError(err: unknown) {
  const e = err as any;
  const code = String(e?.code || "");
  if (code === "42703") return true;
  if (code === "42P01") return true;
  if (code === "PGRST204") return true;
  const msg = String(e?.message || "").toLowerCase();
  return msg.includes("column") && msg.includes("does not exist");
}

function cloneOperationHours(value: OperationHours): OperationHours {
  return JSON.parse(JSON.stringify(value)) as OperationHours;
}

function safeNumber(value: unknown) {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : 0;
}

function normalizePlanKey(value: string | null | undefined) {
  const normalized = String(value || "")
    .trim()
    .toLowerCase();
  if (normalized === "essential") return "essencial";
  return normalized;
}

function toPlanLabel(value: string | null | undefined) {
  const raw = String(value || "").trim();
  const plan = normalizePlanKey(raw);
  if (plan === "professional") return "Plano Professional";
  if (plan === "essencial" || plan === "essential") return "Plano Essencial";
  if (!raw) return "Plano não definido";
  if (/^plano\s+/i.test(raw)) return raw;
  return `Plano ${raw}`;
}

function formatPlanPrice(value: number | null | undefined) {
  const amount = safeNumber(value);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatPlanLimit(
  value: number | null | undefined,
  singular: string,
  plural: string
) {
  const amount = safeNumber(value);
  if (amount < 0) return "Ilimitado";
  if (amount === 1) return `1 ${singular}`;
  return `${amount} ${plural}`;
}

function sortTeamRows(rows: TeamManagementRow[]) {
  return [...rows].sort((left, right) =>
    left.fullName.localeCompare(right.fullName, "pt-BR")
  );
}

function recomputeTeamPlan(
  plan: TeamPlanSummary | null,
  rows: TeamManagementRow[]
) {
  if (!plan) return null;

  const usedDoctors = rows.filter(
    member => member.memberKind === "doctor"
  ).length;
  const usedSecretaries = rows.filter(
    member => member.memberKind === "secretary"
  ).length;

  return {
    ...plan,
    usedDoctors,
    usedSecretaries,
    remainingDoctors:
      plan.maxDoctors < 0 ? -1 : Math.max(0, plan.maxDoctors - usedDoctors),
    remainingSecretaries:
      plan.maxSecretaries < 0
        ? -1
        : Math.max(0, plan.maxSecretaries - usedSecretaries),
  } satisfies TeamPlanSummary;
}

function mergeMemberIntoRows(rows: TeamManagementRow[], member: TeamMember) {
  const hasExisting = rows.some(row => row.id === member.id);
  const nextRows = hasExisting
    ? rows.map(row => (row.id === member.id ? member : row))
    : [...rows, member];

  return sortTeamRows(nextRows);
}

type SettingsTeamCache = {
  rows: TeamManagementRow[];
  plan: TeamPlanSummary | null;
  canManage: boolean;
  notice: string | null;
  error: string | null;
};

export default function Settings() {
  const { user } = useAuth();
  const userId = user?.id || null;
  const queryClient = useQueryClient();
  const [location] = useLocation();

  const viewerEmail = String(user?.email || "").trim();
  const viewerFullName =
    String((user as any)?.user_metadata?.full_name || "").trim() || null;

  const settingsPage = useSettingsPageData({
    userId,
    viewerEmail,
    viewerFullName,
  });

  const settingsData = settingsPage.data;
  const clinicId = settingsPage.clinicId;
  const loading = settingsPage.isInitialLoading;
  const loadError = settingsPage.loadError;
  const teamLoading = settingsPage.teamLoading;

  const [clinicProfile, setClinicProfile] =
    useState<ClinicProfileDraft>(EMPTY_CLINIC_PROFILE);
  const [initialClinicProfile, setInitialClinicProfile] =
    useState<ClinicProfileDraft>(EMPTY_CLINIC_PROFILE);
  const [operationHours, setOperationHours] = useState<OperationHours>(() =>
    buildOperationHours({
      enabledDays: ["mon", "tue", "wed", "thu", "fri"],
      start: "08:00",
      end: "18:00",
    })
  );
  const [initialOperationHours, setInitialOperationHours] =
    useState<OperationHours | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);
  const hydratedClinicIdRef = useRef<string | null>(null);

  const subscriptionPlanName = settingsData?.subscriptionPlanName || "";
  const subscriptionStatus = settingsData?.subscriptionStatus || "";
  const subscriptionSummary = settingsData?.subscriptionSummary || "";
  const monthlyPatientsValue = settingsData?.monthlyPatientsValue || "";
  const monthlyPatientsMeta = settingsData?.monthlyPatientsMeta || "";
  const monthlyPatientsProgress = settingsData?.monthlyPatientsProgress ?? null;
  const monthlyPatientsUnlimited =
    settingsData?.monthlyPatientsUnlimited ?? false;
  const clinicAreaId = settingsData?.clinicAreaId ?? null;
  const clinicAssistantSpecialties =
    settingsData?.clinicAssistantSpecialties ?? [];
  const teamRows = settingsData?.teamRows ?? [];
  const teamPlan = settingsData?.teamPlan ?? null;
  const teamCanManage = settingsData?.teamCanManage ?? false;
  const teamError = settingsData?.teamError ?? null;
  const planOptions = settingsData?.planOptions ?? [];
  const capabilities = settingsPage.capabilities;
  const whatsappEvolution = capabilities?.whatsapp_evolution;
  const whatsappMeta = capabilities?.whatsapp_meta;
  const whatsappAvailable =
    isCapabilityAvailable(capabilities, "whatsapp_evolution") ||
    isCapabilityAvailable(capabilities, "whatsapp_meta");
  const whatsappCapability =
    (whatsappEvolution?.available ? whatsappEvolution : null) ||
    (whatsappMeta?.available ? whatsappMeta : null) ||
    whatsappEvolution ||
    whatsappMeta;
  const billingAvailable = isCapabilityAvailable(
    capabilities,
    "subscription_billing"
  );
  const googleOauth = capabilities?.google_oauth;
  const googleSync = capabilities?.google_calendar_sync;
  const canManageWhatsApp = Boolean(
    settingsData?.memberIsAdmin || settingsData?.memberRole === "owner"
  );
  const whatsAppConnection = useClinicWhatsAppConnection(
    whatsappAvailable ? clinicId : ""
  );

  useEffect(() => {
    if (!settingsData || !clinicId) return;
    if (hydratedClinicIdRef.current === clinicId) return;

    hydratedClinicIdRef.current = clinicId;
    const hydratedProfile = createClinicProfileDraft({
      name: settingsData.clinicName,
      phone: settingsData.clinicPhone,
      address: settingsData.clinicAddress,
      city: settingsData.clinicCity,
      state: settingsData.clinicState,
    });
    setClinicProfile(hydratedProfile);
    setInitialClinicProfile(hydratedProfile);
    setOperationHours(cloneOperationHours(settingsData.operationHours));
    setInitialOperationHours(cloneOperationHours(settingsData.operationHours));
    setSaveError(null);
    setSaved(false);
  }, [clinicId, settingsData]);

  const enabledDays = useMemo(
    () =>
      DAYS.filter(day => Boolean(operationHours[day.id]?.enabled)).map(
        day => day.id
      ) as DayId[],
    [operationHours]
  );

  const dirty = useMemo(() => {
    if (!initialOperationHours) return false;
    if (JSON.stringify(clinicProfile) !== JSON.stringify(initialClinicProfile))
      return true;
    try {
      return (
        JSON.stringify(operationHours) !== JSON.stringify(initialOperationHours)
      );
    } catch {
      return true;
    }
  }, [
    clinicProfile,
    initialClinicProfile,
    initialOperationHours,
    operationHours,
  ]);

  useEffect(() => {
    if (!saved) return;
    const timeoutId = window.setTimeout(() => setSaved(false), 2200);
    return () => window.clearTimeout(timeoutId);
  }, [saved]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    setWhatsAppModalOpen(
      whatsappAvailable && params.get("integration") === "whatsapp"
    );
  }, [location, whatsappAvailable]);

  useEffect(() => {
    if (!whatsAppModalOpen || !clinicId) return;
    void whatsAppConnection.refreshConnection().catch(() => undefined);
  }, [clinicId, whatsAppConnection.refreshConnection, whatsAppModalOpen]);

  const handleWhatsAppModalChange = (open: boolean) => {
    if (open && !whatsappAvailable) return;
    setWhatsAppModalOpen(open);
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (open) {
      url.searchParams.set("integration", "whatsapp");
    } else {
      url.searchParams.delete("integration");
    }
    window.history.replaceState(
      {},
      "",
      `${url.pathname}${url.search}${url.hash}`
    );
  };

  const validate = () => {
    const profileError = validateClinicProfile(clinicProfile);
    if (profileError) return profileError;
    if (!enabledDays.length) return "Selecione pelo menos um dia de operação.";
    for (const dayId of enabledDays) {
      const row = operationHours[dayId];
      if (!row) continue;
      if (!isStartBeforeEnd(row.start, row.end))
        return "Revise o horário de atendimento.";
      if (row.break_enabled) {
        if (!isStartBeforeEnd(row.break_start, row.break_end))
          return "Revise o intervalo de almoço.";
        if (
          !intervalFitsWithinDay(
            row.start,
            row.end,
            row.break_start,
            row.break_end
          )
        ) {
          return "O intervalo de almoço precisa estar dentro do horário de atendimento.";
        }
      }
    }
    return null;
  };

  const saveClinicSettingsMutation = useMutation({
    mutationFn: async () => {
      if (!clinicId) throw new Error("Não foi possível identificar a clínica.");

      const nextOperationHours = cloneOperationHours(operationHours);
      const activeDays = DAYS.filter(day =>
        Boolean(nextOperationHours[day.id]?.enabled)
      ).map(day => day.id) as DayId[];

      if (!activeDays.length) {
        throw new Error("Selecione pelo menos um dia de operação.");
      }

      const minStart = activeDays.reduce((min, dayId) => {
        const value = nextOperationHours[dayId]?.start || min;
        return value < min ? value : min;
      }, nextOperationHours[activeDays[0]]?.start || "08:00");

      const maxEnd = activeDays.reduce((max, dayId) => {
        const value = nextOperationHours[dayId]?.end || max;
        return value > max ? value : max;
      }, nextOperationHours[activeDays[0]]?.end || "18:00");

      const breakDays = activeDays.filter(dayId =>
        Boolean(nextOperationHours[dayId]?.break_enabled)
      );
      const hasAnyBreak = breakDays.length > 0;
      const defaultBreakStart = "12:00";
      const defaultBreakEnd = "13:30";

      const breakStartGlobal = hasAnyBreak
        ? breakDays.reduce(
            (min, dayId) => {
              const value = String(
                nextOperationHours[dayId]?.break_start || defaultBreakStart
              ).slice(0, 5);
              return value < min ? value : min;
            },
            String(
              nextOperationHours[breakDays[0]]?.break_start || defaultBreakStart
            ).slice(0, 5)
          )
        : defaultBreakStart;

      const breakEndGlobal = hasAnyBreak
        ? breakDays.reduce(
            (max, dayId) => {
              const value = String(
                nextOperationHours[dayId]?.break_end || defaultBreakEnd
              ).slice(0, 5);
              return value > max ? value : max;
            },
            String(
              nextOperationHours[breakDays[0]]?.break_end || defaultBreakEnd
            ).slice(0, 5)
          )
        : defaultBreakEnd;

      const normalizedProfile = normalizeClinicProfile(clinicProfile);

      const payloadFull: Record<string, any> = {
        ...normalizedProfile,
        operation_days: activeDays,
        operation_hours: nextOperationHours,
        shift_morning_enabled: true,
        shift_morning_start: minStart,
        shift_morning_end: hasAnyBreak ? breakStartGlobal : maxEnd,
        shift_afternoon_enabled: hasAnyBreak,
        shift_afternoon_start: hasAnyBreak ? breakEndGlobal : null,
        shift_afternoon_end: hasAnyBreak ? maxEnd : null,
      };

      await updateClinic(clinicId, payloadFull);

      return {
        normalizedProfile,
        nextOperationHours,
      };
    },
    onSuccess: async ({ normalizedProfile, nextOperationHours }) => {
      if (!clinicId) return;

      const persistedProfile = createClinicProfileDraft({
        name: normalizedProfile.name,
        phone: normalizedProfile.phone,
        address: normalizedProfile.address,
        city: normalizedProfile.city,
        state: normalizedProfile.state,
      });
      setClinicProfile(persistedProfile);
      setInitialClinicProfile(persistedProfile);
      setInitialOperationHours(cloneOperationHours(nextOperationHours));
      setSaved(true);

      queryClient.setQueryData(
        settingsQueryKeys.clinicBase(clinicId),
        (current: any) =>
          current
            ? {
                ...current,
                clinicName: normalizedProfile.name,
                clinicPhone: normalizedProfile.phone,
                clinicAddress: normalizedProfile.address,
                clinicCity: normalizedProfile.city,
                clinicState: normalizedProfile.state,
                operationHours: cloneOperationHours(nextOperationHours),
              }
            : current
      );

      await queryClient.invalidateQueries({
        queryKey: settingsQueryKeys.clinicBase(clinicId),
      });
    },
    onError: error => {
      if (import.meta.env.DEV) {
        console.warn("[Settings] unexpected save error:", error);
      }
      setSaveError(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar suas configurações. Tente novamente."
      );
    },
  });

  const createTeamMemberMutation = useMutation({
    mutationFn: async (input: TeamMemberInput) => {
      if (!clinicId)
        throw new Error(
          "Não foi possível identificar a clínica para criar o usuário."
        );
      return createClinicTeamMember(clinicId, input);
    },
    onSuccess: createdMember => {
      if (!clinicId) return;

      queryClient.setQueryData<SettingsTeamCache | undefined>(
        settingsQueryKeys.team(clinicId),
        current => {
          if (!current) return current;

          const rows = mergeMemberIntoRows(current.rows, createdMember);
          return {
            ...current,
            rows,
            plan: recomputeTeamPlan(current.plan, rows),
          };
        }
      );

      toast.success("Usuário criado com sucesso", {
        description: `${createdMember.fullName} já aparece na equipe como convidado pendente.`,
      });

      void queryClient.invalidateQueries({
        queryKey: settingsQueryKeys.team(clinicId),
      });
    },
  });

  const updateTeamMemberMutation = useMutation({
    mutationFn: async ({
      memberId,
      input,
    }: {
      memberId: string;
      input: TeamMemberUpdateInput;
    }) => {
      if (!clinicId)
        throw new Error(
          "Não foi possível identificar a clínica para editar o usuário."
        );
      return updateClinicTeamMember(clinicId, memberId, input);
    },
    onSuccess: updatedMember => {
      if (!clinicId) return;

      queryClient.setQueryData<SettingsTeamCache | undefined>(
        settingsQueryKeys.team(clinicId),
        current => {
          if (!current) return current;

          const rows = mergeMemberIntoRows(current.rows, updatedMember);
          return {
            ...current,
            rows,
            plan: recomputeTeamPlan(current.plan, rows),
          };
        }
      );

      toast.success("Usuário atualizado com sucesso", {
        description: `${updatedMember.fullName} agora está sincronizado com a equipe da clínica.`,
      });

      void queryClient.invalidateQueries({
        queryKey: settingsQueryKeys.team(clinicId),
      });
    },
  });

  const saving = saveClinicSettingsMutation.isPending;
  const teamCardLoading =
    teamLoading ||
    createTeamMemberMutation.isPending ||
    updateTeamMemberMutation.isPending;

  const onSave = async () => {
    setSaveError(null);
    setSaved(false);

    const validationError = validate();
    if (validationError) {
      setSaveError(validationError);
      return;
    }

    if (!clinicId) {
      setSaveError("Não foi possível identificar a clínica.");
      return;
    }

    try {
      await saveClinicSettingsMutation.mutateAsync();
    } catch {
      // handled by mutation callbacks
    }
  };

  const openPlanBilling = () => {
    navigateToAppPath("/billing");
  };

  const handleCreateTeamMember = async (input: TeamMemberInput) => {
    await createTeamMemberMutation.mutateAsync(input);
  };

  const handleUpdateTeamMember = async (
    memberId: string,
    input: TeamMemberUpdateInput
  ) => {
    await updateTeamMemberMutation.mutateAsync({ memberId, input });
  };

  return (
    <div className="min-h-screen bg-[var(--cc-theme-bg)] text-[var(--cc-theme-fg)] relative overflow-hidden">
      <div className="pointer-events-none absolute -top-20 -left-24 w-[520px] h-[520px] rounded-full bg-[var(--cc-theme-accent-soft)] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-28 w-[640px] h-[640px] rounded-full bg-[var(--cc-theme-accent-soft)] blur-3xl" />

      <AppContainer className={cn("space-y-12", dirty && "pb-40")}>
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="min-w-0">
            <p className="text-[11px] font-900 uppercase tracking-[0.32em] font-['Space_Grotesk'] text-[var(--cc-theme-muted)]">
              Configurações
            </p>
            <h1 className="mt-2 text-4xl md:text-5xl font-900 font-['Syne'] tracking-tight">
              Configurações do sistema
            </h1>
            <p className="mt-3 text-[14px] md:text-[15px] text-[var(--cc-theme-muted)] font-['Space_Grotesk'] font-600 max-w-2xl">
              Atualize o perfil, a operação e os acessos da sua clínica.
            </p>
          </div>

          {saved || dirty ? (
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "inline-flex items-center gap-2 px-3 py-2 rounded-full border text-[11px] font-900 uppercase tracking-[0.18em] font-['Space_Grotesk']",
                  saved
                    ? "bg-[var(--cc-theme-accent-soft)] text-[var(--cc-theme-accent)] border-[color:var(--cc-theme-accent)]"
                    : "bg-[var(--cc-theme-card)] text-[var(--cc-theme-fg)] border-[color:var(--cc-theme-card-border)]"
                )}
              >
                <span className="w-2 h-2 rounded-full bg-[var(--cc-theme-accent)]" />
                <span>{saved ? "Salvo" : "Pendentes"}</span>
              </div>
            </div>
          ) : null}
        </section>

        {loadError ? (
          <div className="cc-glass-card rounded-3xl p-6 border border-red-500/20 bg-red-500/10">
            <p className="text-red-100 font-['Syne'] font-800 text-lg">
              Não foi possível abrir as configurações
            </p>
            <p className="mt-2 text-sm text-red-100/80 font-['Space_Grotesk'] font-600">
              {loadError}
            </p>
          </div>
        ) : null}

        {saveError ? (
          <div className="cc-glass-card rounded-3xl p-6 border border-red-500/20 bg-red-500/10">
            <p className="text-red-100 font-['Space_Grotesk'] font-700">
              {saveError}
            </p>
          </div>
        ) : null}

        <ClinicProfileSection
          profile={clinicProfile}
          onChange={setClinicProfile}
          loading={loading}
          saving={saving}
        />

        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <span className="size-11 rounded-2xl bg-[var(--cc-theme-accent-soft)] border border-[color:var(--cc-theme-card-border)] flex items-center justify-center text-[var(--cc-theme-accent)]">
              <CalendarDays className="size-5" strokeWidth={2.4} />
            </span>
            <div>
              <h2 className="text-2xl font-900 font-['Syne'] tracking-tight">
                Horários de funcionamento
              </h2>
              <p className="mt-1 text-[13px] text-[var(--cc-theme-muted)] font-['Space_Grotesk'] font-600">
                Defina os períodos disponíveis para a operação da clínica.
              </p>
            </div>
          </div>

          <OperatingHoursEditor
            value={operationHours}
            onChange={setOperationHours}
            className="md:space-y-8"
            showTimezoneNote
            timezoneNote={`Todos os horários usam o fuso ${settingsData?.clinicTimezone || "America/Sao_Paulo"}.`}
            disabled={loading || saving}
          />
        </section>

        <SubscriptionBento
          loading={loading}
          planName={subscriptionPlanName}
          subscriptionStatus={subscriptionStatus}
          subscriptionSummary={subscriptionSummary}
          monthlyPatientsValue={monthlyPatientsValue}
          monthlyPatientsMeta={monthlyPatientsMeta}
          monthlyPatientsProgress={monthlyPatientsProgress}
          monthlyPatientsUnlimited={monthlyPatientsUnlimited}
          onManageBilling={openPlanBilling}
          billingAvailable={billingAvailable}
        />

        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <span className="size-11 rounded-2xl bg-[var(--cc-theme-accent-soft)] border border-[color:var(--cc-theme-card-border)] flex items-center justify-center text-[var(--cc-theme-accent)]">
              <PlugIcon className="size-5" />
            </span>
            <div>
              <h2 className="text-2xl font-900 font-['Syne'] tracking-tight">
                Integrações
              </h2>
              <p className="mt-1 text-[13px] text-[var(--cc-theme-muted)] font-['Space_Grotesk'] font-600">
                Integrações ativas para comunicação e agenda.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <IntegrationCard
              title="WhatsApp Business"
              description="Evolution e Meta Cloud API são ativadas separadamente pelo servidor."
              status={
                whatsappAvailable
                  ? whatsAppConnection.statusMeta.label
                  : capabilityStatusLabel(whatsappCapability)
              }
              icon={<WhatsAppIcon className="size-8" />}
              cta={canManageWhatsApp ? "Configurar" : "Ver status"}
              onClick={
                whatsappAvailable
                  ? () => handleWhatsAppModalChange(true)
                  : undefined
              }
              disabled={!clinicId || !whatsappAvailable}
              statusTone={
                whatsappAvailable
                  ? whatsAppConnection.statusMeta.tone
                  : "warning"
              }
              footer={
                <div className="rounded-2xl border border-[color:var(--cc-theme-card-border)] bg-[var(--cc-theme-card)] px-4 py-3">
                  <p className="text-[11px] font-900 uppercase tracking-[0.18em] text-[var(--cc-theme-muted)] font-['Space_Grotesk']">
                    Estado operacional
                  </p>
                  <p className="mt-2 text-[13px] font-800 text-[var(--cc-theme-fg)] font-['Syne']">
                    {whatsAppConnection.connection?.lastEvent?.message ||
                      (whatsAppConnection.connection?.operationalStatus ===
                      "onboarding"
                        ? "Onboarding oficial em andamento."
                        : whatsAppConnection.connection?.operationalStatus ===
                            "action_required"
                          ? "A Meta sinalizou ação necessária para essa clínica."
                          : "Nenhum evento crítico recente.")}
                  </p>
                </div>
              }
            />
            <IntegrationCard
              title="Google Calendar"
              description="OAuth e sincronização permanecem indisponíveis até implementação e validação próprias."
              status={capabilityStatusLabel(
                googleSync?.available ? googleSync : googleOauth
              )}
              icon={<GoogleCalendarIcon className="size-8" />}
              cta="Indisponível"
              disabled
              statusTone="warning"
            />
          </div>
        </section>

        {teamError ? (
          <div className="cc-glass-card rounded-3xl p-5 border border-red-500/20 bg-red-500/10">
            <p className="text-red-100 font-['Syne'] font-800 text-base">
              Gestão de equipe indisponível
            </p>
            <p className="mt-2 text-sm text-red-100/80 font-['Space_Grotesk'] font-600">
              {teamError}
            </p>
          </div>
        ) : null}

        <TeamManagementCard
          rows={teamRows}
          plan={teamPlan}
          clinicAreaId={clinicAreaId}
          clinicSpecialties={clinicAssistantSpecialties}
          canManage={teamCanManage}
          loading={teamCardLoading}
          onCreate={handleCreateTeamMember}
          onUpdate={handleUpdateTeamMember}
          onManagePlan={openPlanBilling}
        />

        <ThemeSelector />

        <SecurityOverview />
      </AppContainer>

      {dirty ? (
        <section
          aria-label="Salvar alterações pendentes"
          className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[65] ml-auto max-w-2xl rounded-3xl border border-[color:var(--cc-theme-card-border)] bg-[var(--cc-theme-card-solid)]/95 p-5 text-[var(--cc-theme-fg)] shadow-[0_24px_70px_rgba(0,0,0,0.28)] backdrop-blur-2xl sm:p-6 lg:left-auto lg:right-8 lg:w-[min(42rem,calc(100vw-8rem))]"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-900 uppercase tracking-[0.28em] text-[var(--cc-theme-accent)] font-['Space_Grotesk']">
                Alterações pendentes
              </p>
              <p className="mt-2 text-[13px] text-[var(--cc-theme-muted)] font-['Space_Grotesk'] font-600">
                Salve o perfil e os horários antes de sair.
              </p>
            </div>

            <button
              type="button"
              onClick={onSave}
              disabled={loading || saving}
              className={cn(
                "inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-4 font-['Syne'] font-900 text-[12px] uppercase tracking-[0.22em] transition-all",
                "bg-[var(--cc-theme-action-bg)] text-[var(--cc-theme-action-fg)] hover:brightness-110 active:scale-[0.99]",
                "disabled:opacity-50 disabled:cursor-not-allowed"
              )}
            >
              <Save className="size-4" strokeWidth={2.6} />
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </section>
      ) : null}

      <WhatsAppIntegrationModal
        open={whatsAppModalOpen}
        onOpenChange={handleWhatsAppModalChange}
        clinicName={clinicProfile.name || settingsData?.clinicName || "Clínica"}
        canManage={canManageWhatsApp}
        connection={whatsAppConnection.connection}
        loading={whatsAppConnection.loading}
        isStarting={whatsAppConnection.isStarting}
        pollingActive={whatsAppConnection.pollingActive}
        error={whatsAppConnection.error}
        onRefresh={whatsAppConnection.refreshConnection}
        onStartConnection={whatsAppConnection.startConnection}
      />
    </div>
  );
}
