/**
 * Onboarding do tenant (clínica).
 * O tenant do SaaS é sempre a clínica (mesmo no plano individual).
 *
 * O trial (14 dias) é iniciado na etapa final de billing, com cartão salvo e primeira cobrança vencendo só no fim do período gratuito.
 */
import { useAuth } from "@/contexts/AuthContext";
import medcortexLogo from "@/assets/logo.png";
import { navigateToAppPath } from "@/lib/appOrigin";
import {
  createClinicDraft,
  getClinic,
  listMyClinics,
  transitionOnboarding,
  updateClinic,
} from "@/lib/clinicOperationsApi";
import {
  OnboardingBootstrapTimeoutError,
  runOnboardingBootstrap,
} from "@/lib/onboardingBootstrap";
import { useClinicCapabilities } from "@/hooks/useClinicCapabilities";
import { isCapabilityAvailable } from "@/lib/capabilitiesApi";
import { motion } from "framer-motion";
import { LogOut, RefreshCw, User, Users } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useRoute } from "wouter";
import {
  normalizeOnboardingStep,
  ONBOARDING_FIRST_STEP,
  ONBOARDING_LAST_STEP,
  ONBOARDING_STATE_VERSION,
  ONBOARDING_STEPS,
  type OnboardingStep,
} from "cortexos-contracts/onboarding";
import Step2ClinicLocation from "@/pages/onboarding/Step2ClinicLocation";
import Step3AiAssistant from "@/pages/onboarding/Step3AiAssistant";
import Step4Schedule from "@/pages/onboarding/Step4Schedule";
import Step5Services from "@/pages/onboarding/Step5Services";
import Step6AiConfig from "@/pages/onboarding/Step6AiConfig";
import Step7Launch from "@/pages/onboarding/Step7Launch";
import Step8Billing from "@/pages/onboarding/Step8Billing";

type Plan = "essencial" | "professional";

function onboardingPath(step: OnboardingStep) {
  return `/onboarding/${step}`;
}

function CenteredStatusCard({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="min-h-screen bg-[var(--cc-bg-base)] text-[var(--cc-text-body)] flex items-center justify-center px-4 relative overflow-hidden text-center">
      <div className="absolute top-0 -left-10 w-72 h-72 bg-[#23D996]/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 -right-10 w-96 h-96 bg-[#025940]/5 rounded-full blur-3xl" />

      <div className="w-full max-w-md relative z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="bg-[var(--cc-bg-white)] border border-[var(--cc-border)] rounded-3xl p-8 shadow-[0_10px_40px_rgba(2,89,64,0.05)]"
        >
          <div className="w-10 h-10 mx-auto mb-5 rounded-full border-2 border-[var(--cc-tertiary)] border-t-transparent animate-spin" />
          <p className="font-['Syne'] font-800 text-[var(--cc-primary)] text-lg">
            {title}
          </p>
          <p className="mt-2 text-[13px] text-[var(--cc-text-muted)] opacity-70 font-['Space_Grotesk']">
            {subtitle}
          </p>
        </motion.div>
      </div>
    </div>
  );
}

function OnboardingRecoveryCard({
  title,
  subtitle,
  retrying,
  onRetry,
  onExit,
}: {
  title: string;
  subtitle: string;
  retrying: boolean;
  onRetry: () => void;
  onExit: () => Promise<void>;
}) {
  return (
    <div
      className="min-h-screen bg-[var(--cc-bg-base)] text-[var(--cc-text-body)] flex items-center justify-center px-4 text-center"
      role="alert"
    >
      <div className="w-full max-w-md rounded-3xl border border-[var(--cc-border)] bg-[var(--cc-bg-white)] p-8 shadow-[0_10px_40px_rgba(2,89,64,0.08)]">
        <p className="font-['Syne'] text-xl font-800 text-[var(--cc-primary)]">
          {title}
        </p>
        <p className="mt-3 text-sm text-[var(--cc-text-muted)]">{subtitle}</p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            className="cc-btn-primary flex-1 justify-center"
            disabled={retrying}
            onClick={onRetry}
          >
            <RefreshCw className={retrying ? "animate-spin" : ""} size={18} />
            {retrying ? "Tentando novamente…" : "Tentar novamente"}
          </button>
          <button
            type="button"
            className="cc-btn-secondary flex-1 justify-center"
            disabled={retrying}
            onClick={() => void onExit()}
          >
            <LogOut size={18} />
            Sair com segurança
          </button>
        </div>
      </div>
    </div>
  );
}

function OnboardingCompletionCard({
  onComplete,
  onExit,
}: {
  onComplete: () => Promise<void>;
  onExit: () => Promise<void>;
}) {
  const inFlightRef = useRef(false);
  const [retrying, setRetrying] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const attemptCompletion = async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setRetrying(true);
    setFailure(null);
    try {
      await onComplete();
    } catch (error) {
      setFailure(
        error instanceof Error
          ? error.message
          : "Não foi possível concluir o onboarding."
      );
    } finally {
      inFlightRef.current = false;
      setRetrying(false);
    }
  };

  useEffect(() => {
    void attemptCompletion();
    // Completion runs once on entry. Further attempts are explicitly initiated
    // by the user so a persistent failure cannot cause an automatic retry loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (failure) {
    return (
      <OnboardingRecoveryCard
        title="Não foi possível concluir seu onboarding"
        subtitle={failure}
        retrying={retrying}
        onRetry={() => void attemptCompletion()}
        onExit={onExit}
      />
    );
  }

  return (
    <CenteredStatusCard
      title="Concluindo seu onboarding…"
      subtitle="Só um instante para entrar no sistema."
    />
  );
}

export default function Onboarding() {
  const { user, signOut: signOutSession } = useAuth();
  const userId = user?.id || null;
  const [match, params] = useRoute("/onboarding/:step");
  const stepFromUrl = match ? params?.step : ONBOARDING_STEPS.clinicProfile;
  const currentStep = normalizeOnboardingStep(stepFromUrl);
  const hasEditedPlanRef = useRef(false);
  const hasBootstrappedRef = useRef(false);

  const [clinicId, setClinicId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem("cc_clinic_id") || "";
      const v = raw.trim();
      return v ? v : null;
    } catch {
      return null;
    }
  });
  const [onboardingStep, setOnboardingStep] = useState<number>(
    ONBOARDING_FIRST_STEP
  );
  const [onboardingDone, setOnboardingDone] = useState(false);
  const [clinicName, setClinicName] = useState("");
  // Plano desejado (sem iniciar trial aqui). Podemos mudar no fim do onboarding.
  const [plan, setPlan] = useState<Plan>("essencial");
  const [whatsappDigits, setWhatsappDigits] = useState("");
  const [loading, setLoading] = useState(false);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [bootstrapAttempt, setBootstrapAttempt] = useState(0);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const capabilityQuery = useClinicCapabilities(clinicId);
  const capabilities = capabilityQuery.data?.capabilities;
  const evolutionAvailable = isCapabilityAvailable(
    capabilities,
    "whatsapp_evolution"
  );
  const metaAvailable = isCapabilityAvailable(capabilities, "whatsapp_meta");
  const whatsappAvailable = evolutionAvailable || metaAvailable;
  const whatsappProvider = evolutionAvailable ? "evolution" : "meta";
  const billingAvailable = isCapabilityAvailable(
    capabilities,
    "subscription_billing"
  );

  const digitsOnly = (value: string) => value.replace(/\D/g, "");
  const formatBrPhone = (digits: string) => {
    const d = digitsOnly(digits).slice(0, 11);
    const ddd = d.slice(0, 2);
    const rest = d.slice(2);
    if (!ddd) return "";
    if (!rest) return `(${ddd})`;
    const isMobile = rest.length > 8;
    const headLen = isMobile ? 5 : 4;
    const head = rest.slice(0, headLen);
    const tail = rest.slice(headLen);
    if (!tail) return `(${ddd}) ${head}`;
    return `(${ddd}) ${head}-${tail}`;
  };

  const whatsappE164 = useMemo(() => {
    const d = digitsOnly(whatsappDigits);
    return d ? `+55${d}` : "";
  }, [whatsappDigits]);

  useEffect(() => {
    // Prefill from auth metadata or local pending value.
    try {
      const pending =
        window.localStorage.getItem("cc_pending_whatsapp_e164") || "";
      const meta = (user as any)?.user_metadata?.whatsapp_e164 as
        | string
        | undefined;
      const e164 = (meta || pending || "").trim();
      if (e164.startsWith("+55")) {
        const next = digitsOnly(e164).slice(2, 13);
        setWhatsappDigits(prev => (digitsOnly(prev).length ? prev : next));
      }
    } catch {
      // ignore
    }
    try {
      const fullName = (user as any)?.user_metadata?.full_name as
        | string
        | undefined;
      const n = String(fullName || "").trim();
      if (n && !clinicName.trim()) {
        // Prefill as "Clínica <nome>" (but avoid double prefix).
        const lowered = n.toLowerCase();
        const alreadyClinic =
          lowered.startsWith("clínica ") ||
          lowered.startsWith("clínica-") ||
          lowered.startsWith("clinica ") ||
          lowered.startsWith("clinica-") ||
          lowered === "clínica" ||
          lowered === "clinica";
        setClinicName(alreadyClinic ? n : `Clínica ${n}`);
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    // Load clinic + onboarding progress. This enables "resume where you left off".
    let cancelled = false;
    const lifecycleController = new AbortController();
    async function checkExisting() {
      if (!userId) {
        setBootstrapping(false);
        return;
      }
      const showBlockingLoader = !hasBootstrappedRef.current;
      if (showBlockingLoader) setBootstrapping(true);
      setBootstrapError(null);
      try {
        await runOnboardingBootstrap(
          async signal => {
            // Prefer the clinic id already stored on the client (resume stability),
            // otherwise fall back to the user's active membership.
            // If there is more than one clinic, prefer the owner clinic.
            let preferredCid = "";
            try {
              preferredCid = (
                window.localStorage.getItem("cc_clinic_id") || ""
              ).trim();
            } catch {
              preferredCid = "";
            }

            const loadClinic = async (cid: string) => {
              try {
                return {
                  clinic: await getClinic(cid, { signal }),
                  error: null,
                };
              } catch (error) {
                if (signal.aborted) throw error;
                return { clinic: null, error };
              }
            };

            let cid = preferredCid;
            let clinic: any = null;
            if (cid) {
              const res = await loadClinic(cid);
              if (!res.error && res.clinic?.id) {
                clinic = res.clinic;
              } else {
                cid = "";
              }
            }

            if (!cid) {
              const memberships = await listMyClinics({ signal });
              if (cancelled) return;
              const preferredMembership =
                memberships.find(
                  row =>
                    String(row?.role || "")
                      .trim()
                      .toLowerCase() === "owner"
                ) ||
                memberships[0] ||
                null;
              cid = String(
                preferredMembership?.clinic_id || preferredMembership?.id || ""
              );
              if (!cid) {
                try {
                  window.localStorage.removeItem("cc_clinic_id");
                } catch {}
                setClinicId(null);
                return;
              }
              const res = await loadClinic(cid);
              if (cancelled) return;
              if (res.error) throw res.error;
              clinic = res.clinic;
            }

            if (cancelled) return;

            setClinicId(cid);
            try {
              window.localStorage.setItem("cc_clinic_id", cid);
            } catch {
              // ignore
            }

            if (cancelled) return;

            const stateVersion = Number(
              (clinic as any)?.onboarding_version ?? ONBOARDING_STATE_VERSION
            );
            if (stateVersion !== ONBOARDING_STATE_VERSION) {
              setBootstrapError(
                "Esta versão do onboarding não é compatível. Atualize a página ou saia com segurança."
              );
              setClinicId(null);
              return;
            }

            const existingName =
              ((clinic as any)?.name as string | null | undefined) || "";
            if (existingName) {
              setClinicName(prev => (prev?.trim() ? prev : existingName));
            }
            const existingPhone =
              ((clinic as any)?.phone as string | null | undefined) || "";
            if (existingPhone) {
              let d = digitsOnly(existingPhone);
              if (d.startsWith("55") && d.length > 11) d = d.slice(2);
              setWhatsappDigits(prev =>
                digitsOnly(prev).length ? prev : d.slice(0, 11)
              );
            }
            const existingPlan =
              ((clinic as any)?.desired_plan as Plan | null | undefined) ||
              null;
            if (
              !hasEditedPlanRef.current &&
              (existingPlan === "essencial" || existingPlan === "professional")
            ) {
              setPlan(existingPlan);
            }

            const step = normalizeOnboardingStep(
              (clinic as any)?.onboarding_step
            );
            const done = Boolean((clinic as any)?.onboarding_completed_at);
            setOnboardingStep(step);
            setOnboardingDone(done);

            // Mark as bootstrapped once we have clinic + progress in memory.
            // This prevents flashing a blocking loader on subsequent re-renders
            // (e.g. token refresh / route changes).
            hasBootstrappedRef.current = true;

            if (done) {
              navigateToAppPath("/dashboard");
              return;
            }
            if (!match) {
              navigateToAppPath(onboardingPath(step));
              return;
            }
          },
          { cancellationSignal: lifecycleController.signal }
        );
      } catch (bootstrapFailure) {
        if (cancelled || lifecycleController.signal.aborted) return;
        hasBootstrappedRef.current = false;
        setBootstrapError(
          bootstrapFailure instanceof OnboardingBootstrapTimeoutError
            ? "O carregamento demorou mais que o esperado. Verifique sua conexão e tente novamente."
            : "Não foi possível recuperar o progresso agora. Seus dados continuam salvos; tente novamente."
        );
      } finally {
        if (!cancelled) setBootstrapping(false);
      }
    }
    void checkExisting();
    return () => {
      cancelled = true;
      lifecycleController.abort();
    };
  }, [userId, match, bootstrapAttempt]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!clinicName.trim()) {
      setError("Informe o nome da clínica.");
      return;
    }
    if (digitsOnly(whatsappDigits).length < 10) {
      setError("Informe um WhatsApp válido (com DDD).");
      return;
    }

    setLoading(true);
    try {
      const persistedNextStep = Math.max(
        onboardingStep,
        ONBOARDING_STEPS.clinicLocation
      );

      // If a clinic already exists for this user, update it instead of creating a new one.
      if (clinicId) {
        await updateClinic(clinicId, {
          name: clinicName.trim(),
          phone: whatsappE164,
          desired_plan: plan,
        });
        const transition = await transitionOnboarding(clinicId, {
          toStep: normalizeOnboardingStep(persistedNextStep),
        });

        setOnboardingStep(transition.step);
        setLoading(false);
        // Even if the user already reached later steps, the UX should remain sequential
        // when navigating back to step 1.
        navigateToAppPath(onboardingPath(ONBOARDING_STEPS.clinicLocation));
        return;
      }

      const data = await createClinicDraft({
        name: clinicName.trim(),
        phone: whatsappE164,
        desiredPlan: plan,
      });

      const newId = String(data?.id || "").trim();
      if (!newId) {
        setError("Não foi possível criar sua clínica. Tente novamente.");
        setLoading(false);
        return;
      }

      try {
        window.localStorage.setItem("cc_clinic_id", newId);
        window.localStorage.removeItem("cc_pending_whatsapp_e164");
      } catch {
        // ignore
      }

      // A API cria a clínica na etapa canônica de localização.
      setClinicId(newId);
      setOnboardingStep(ONBOARDING_STEPS.clinicLocation);
      setLoading(false);
      navigateToAppPath(onboardingPath(ONBOARDING_STEPS.clinicLocation));
    } catch (err) {
      if (import.meta.env.DEV) console.error("[Onboarding] error:", err);
      setError(
        "Não foi possível concluir o onboarding. Tente novamente em instantes."
      );
      setLoading(false);
    }
  };

  /**
   * Conclui o fluxo quando nenhuma outra etapa opcional está disponível.
   * A sequência efetiva é decidida pelas capacidades retornadas pelo servidor.
   */
  const finalizandoRef = useRef(false);
  const concluirOnboardingSimplificado = async () => {
    if (!clinicId || finalizandoRef.current) return;
    finalizandoRef.current = true;
    try {
      const transition = await transitionOnboarding(clinicId, {
        toStep: ONBOARDING_LAST_STEP,
        complete: true,
      });
      setOnboardingStep(transition.step);
      setOnboardingDone(Boolean(transition.completedAt));
      if (!transition.completedAt) {
        throw new Error(
          "O servidor não confirmou a conclusão. Tente novamente."
        );
      }
      navigateToAppPath("/dashboard");
    } catch (err) {
      if (import.meta.env.DEV)
        console.error(
          "[Onboarding] erro ao concluir onboarding simplificado:",
          err
        );
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível concluir o onboarding."
      );
      throw err;
    } finally {
      finalizandoRef.current = false;
    }
  };

  const advanceOnboarding = async (toStep: OnboardingStep) => {
    if (!clinicId) {
      throw new Error("Não foi possível identificar sua clínica.");
    }
    const transition = await transitionOnboarding(clinicId, { toStep });
    setOnboardingStep(transition.step);
    navigateToAppPath(onboardingPath(toStep));
  };

  const retryBootstrap = () => {
    setBootstrapError(null);
    setBootstrapping(true);
    setBootstrapAttempt(attempt => attempt + 1);
  };

  const exitOnboardingSafely = async () => {
    try {
      await signOutSession();
    } finally {
      navigateToAppPath("/login");
    }
  };

  if (clinicId && onboardingDone) return null;

  if (bootstrapError) {
    return (
      <OnboardingRecoveryCard
        title="Não foi possível retomar seu onboarding"
        subtitle={bootstrapError}
        retrying={bootstrapping}
        onRetry={retryBootstrap}
        onExit={exitOnboardingSafely}
      />
    );
  }

  // Wait for progress lookup before rendering any step.
  // This prevents "step skipping" by typing a higher step number in the URL.
  if (bootstrapping || (clinicId && capabilityQuery.isLoading)) {
    return (
      <CenteredStatusCard
        title="Retomando seu onboarding…"
        subtitle="Estamos buscando a etapa onde você parou."
      />
    );
  }

  if (clinicId && capabilityQuery.error) {
    return (
      <OnboardingRecoveryCard
        title="Não foi possível carregar os recursos"
        subtitle="Tente novamente para continuar o onboarding com segurança."
        retrying={capabilityQuery.isFetching}
        onRetry={() => void capabilityQuery.refetch()}
        onExit={exitOnboardingSafely}
      />
    );
  }

  // Block skipping forward beyond persisted progress.
  if (match && currentStep > onboardingStep) {
    navigateToAppPath(`/onboarding/${onboardingStep}`);
    return null;
  }

  // Etapa 2 é uma tela full-page (layout Stitch). Não deve ficar dentro do card central.
  if (currentStep === ONBOARDING_STEPS.clinicLocation && clinicId) {
    return (
      <Step2ClinicLocation
        clinicId={clinicId}
        plan={plan}
        clinicName={clinicName}
        onBack={() =>
          navigateToAppPath(onboardingPath(ONBOARDING_STEPS.clinicProfile))
        }
        onDone={async () => {
          await advanceOnboarding(ONBOARDING_STEPS.aiAssistant);
        }}
      />
    );
  }
  if (currentStep === ONBOARDING_STEPS.clinicLocation && !clinicId) {
    // Avoid showing the generic placeholder screen before we load clinicId.
    // If bootstrapping finishes with no clinic, force the user back to step 1.
    if (!bootstrapping) {
      navigateToAppPath(onboardingPath(ONBOARDING_STEPS.clinicProfile));
      return null;
    }
    return (
      <CenteredStatusCard
        title="Carregando sua clínica…"
        subtitle="Só um instante para abrir a etapa 2."
      />
    );
  }

  // Etapa 3 é uma tela full-page (layout Stitch). Não deve ficar dentro do card central.
  if (currentStep === ONBOARDING_STEPS.aiAssistant && clinicId) {
    return (
      <Step3AiAssistant
        clinicId={clinicId}
        persistedStep={onboardingStep}
        onBack={() =>
          navigateToAppPath(onboardingPath(ONBOARDING_STEPS.clinicLocation))
        }
        onDone={async () => {
          await advanceOnboarding(ONBOARDING_STEPS.schedule);
        }}
      />
    );
  }
  if (currentStep === ONBOARDING_STEPS.aiAssistant && !clinicId) {
    // Avoid showing the generic placeholder screen before we load clinicId.
    // If bootstrapping finishes with no clinic, force the user back to step 1.
    if (!bootstrapping) {
      navigateToAppPath(onboardingPath(ONBOARDING_STEPS.clinicProfile));
      return null;
    }
    return (
      <CenteredStatusCard
        title="Carregando sua clínica…"
        subtitle="Só um instante para abrir a etapa 3."
      />
    );
  }

  // Etapa 4 é uma tela full-page (layout Stitch). Não deve ficar dentro do card central.
  if (currentStep === ONBOARDING_STEPS.schedule && clinicId) {
    return (
      <Step4Schedule
        clinicId={clinicId}
        persistedStep={onboardingStep}
        onBack={() =>
          navigateToAppPath(onboardingPath(ONBOARDING_STEPS.aiAssistant))
        }
        onDone={async () => {
          await advanceOnboarding(ONBOARDING_STEPS.services);
        }}
      />
    );
  }
  if (currentStep === ONBOARDING_STEPS.schedule && !clinicId) {
    if (!bootstrapping) {
      navigateToAppPath(onboardingPath(ONBOARDING_STEPS.clinicProfile));
      return null;
    }
    return (
      <CenteredStatusCard
        title="Carregando sua clínica…"
        subtitle="Só um instante para abrir a etapa 4."
      />
    );
  }

  // Etapa 5 é uma tela full-page (layout premium). Não deve ficar dentro do card central.
  if (currentStep === ONBOARDING_STEPS.services && clinicId) {
    return (
      <Step5Services
        clinicId={clinicId}
        persistedStep={onboardingStep}
        onBack={() =>
          navigateToAppPath(onboardingPath(ONBOARDING_STEPS.schedule))
        }
        onDone={async () => {
          await advanceOnboarding(ONBOARDING_STEPS.aiConfiguration);
        }}
      />
    );
  }
  if (currentStep === ONBOARDING_STEPS.services && !clinicId) {
    // Avoid showing the generic placeholder screen before we load clinicId.
    // If bootstrapping finishes with no clinic, force the user back to step 1.
    if (!bootstrapping) {
      navigateToAppPath(onboardingPath(ONBOARDING_STEPS.clinicProfile));
      return null;
    }
    return (
      <CenteredStatusCard
        title="Carregando sua clínica…"
        subtitle="Só um instante para abrir a etapa 5."
      />
    );
  }

  const stepUnavailable =
    currentStep === ONBOARDING_STEPS.whatsappConnection &&
    !whatsappAvailable;
  if (stepUnavailable) {
    const nextStep =
      currentStep < ONBOARDING_STEPS.whatsappConnection && whatsappAvailable
        ? ONBOARDING_STEPS.whatsappConnection
        : ONBOARDING_STEPS.subscriptionBilling;
    navigateToAppPath(onboardingPath(nextStep));
    return null;
  }

  // Etapa 6 é uma tela full-page (configuração do prompt da IA).
  if (currentStep === ONBOARDING_STEPS.aiConfiguration && clinicId) {
    return (
      <Step6AiConfig
        clinicId={clinicId}
        persistedStep={onboardingStep}
        onBack={() =>
          navigateToAppPath(onboardingPath(ONBOARDING_STEPS.services))
        }
        onDone={async () => {
          const nextStep = whatsappAvailable
            ? ONBOARDING_STEPS.whatsappConnection
            : ONBOARDING_STEPS.subscriptionBilling;
          await advanceOnboarding(nextStep);
        }}
      />
    );
  }
  if (currentStep === ONBOARDING_STEPS.aiConfiguration && !clinicId) {
    if (!bootstrapping) {
      navigateToAppPath(onboardingPath(ONBOARDING_STEPS.clinicProfile));
      return null;
    }
    return (
      <CenteredStatusCard
        title="Carregando sua clínica…"
        subtitle="Só um instante para abrir a etapa 6."
      />
    );
  }

  // Etapa 7 é uma tela full-page (Launch / conexão WhatsApp).
  if (currentStep === ONBOARDING_STEPS.whatsappConnection && clinicId) {
    return (
      <Step7Launch
        clinicId={clinicId}
        preferredProvider={whatsappProvider}
        onBack={() =>
          navigateToAppPath(onboardingPath(ONBOARDING_STEPS.aiConfiguration))
        }
        onDone={async () => {
          await advanceOnboarding(ONBOARDING_STEPS.subscriptionBilling);
        }}
      />
    );
  }
  if (currentStep === ONBOARDING_STEPS.whatsappConnection && !clinicId) {
    if (!bootstrapping) {
      navigateToAppPath(onboardingPath(ONBOARDING_STEPS.clinicProfile));
      return null;
    }
    return (
      <CenteredStatusCard
        title="Carregando sua clínica…"
        subtitle="Só um instante para abrir a etapa 7."
      />
    );
  }

  if (currentStep === ONBOARDING_STEPS.subscriptionBilling && clinicId) {
    return (
      <Step8Billing
        clinicId={clinicId}
        billingAvailable={billingAvailable}
        onBack={() =>
          navigateToAppPath(
            onboardingPath(
              whatsappAvailable
                ? ONBOARDING_STEPS.whatsappConnection
                : ONBOARDING_STEPS.aiConfiguration
            )
          )
        }
        onDone={() => {
          setOnboardingDone(true);
          navigateToAppPath("/dashboard");
        }}
      />
    );
  }
  if (currentStep === ONBOARDING_STEPS.subscriptionBilling && !clinicId) {
    if (!bootstrapping) {
      navigateToAppPath(onboardingPath(ONBOARDING_STEPS.clinicProfile));
      return null;
    }
    return (
      <CenteredStatusCard
        title="Carregando sua clínica…"
        subtitle="Só um instante para abrir a etapa de billing."
      />
    );
  }

  if (currentStep !== ONBOARDING_STEPS.clinicProfile) {
    // Safety net: never render the old "Onboarding (x/7)" placeholder card.
    const safe = clinicId
      ? normalizeOnboardingStep(onboardingStep)
      : ONBOARDING_FIRST_STEP;
    navigateToAppPath(onboardingPath(safe));
    return null;
  }

  return (
    <div className="min-h-screen bg-[#E9FDF4] flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute top-0 -left-10 w-72 h-72 bg-[#23D996]/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 -right-10 w-96 h-96 bg-[#025940]/5 rounded-full blur-3xl" />

      <div className="w-full max-w-md relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.6 }}
          className="bg-white border border-[#025940]/[0.08] rounded-3xl p-7 sm:p-8 shadow-[0_10px_40px_rgba(2,89,64,0.05)] relative overflow-hidden"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-[#025940]" />

          <Link
            to="/"
            className="flex flex-col items-center cursor-pointer transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <img
              src={medcortexLogo}
              alt="MedCortex Logo"
              className="h-32 w-auto object-contain filter drop-shadow-sm"
              loading="eager"
            />
          </Link>

          <h2 className="text-2xl font-['Syne'] font-800 text-[#025940] mb-2 text-center tracking-tight mt-4">
            Comece sem pagar nada
          </h2>
          <p className="text-center text-[13px] text-[#005C41] font-['Space_Grotesk'] opacity-70 mb-6">
            Crie sua conta e junte-se a centenas de clínicas que utilizam a
            precisão clínica para escalar operações.
          </p>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="clinic-name"
                className="block text-[13px] font-['Space_Grotesk'] font-700 text-[#005C41] opacity-70 mb-2 uppercase tracking-wider"
              >
                Nome da clínica
              </label>
              <input
                id="clinic-name"
                type="text"
                required
                value={clinicName}
                onChange={e => setClinicName(e.target.value)}
                className="w-full px-5 py-4 rounded-xl bg-[#F4FBF7] border border-[#025940]/[0.08] text-[#0B1F16] placeholder-[#7AA88D] focus:outline-none focus:ring-2 focus:ring-[#23D996]/30 transition-all font-['Space_Grotesk'] text-[15px]"
                placeholder="Ex.: Clínica Silva"
              />
            </div>

            <div>
              <label
                htmlFor="clinic-whatsapp"
                className="block text-[13px] font-['Space_Grotesk'] font-700 text-[#005C41] opacity-70 mb-2 uppercase tracking-wider"
              >
                WhatsApp da clínica
              </label>
              <div className="w-full flex items-stretch rounded-xl bg-[#F4FBF7] border border-[#025940]/[0.08] overflow-hidden focus-within:ring-2 focus-within:ring-[#23D996]/30 transition-all">
                <div className="flex items-center px-4 text-[#025940] opacity-70 font-['Space_Grotesk'] text-[15px] border-r border-[#025940]/10 bg-[#F4FBF7]">
                  +55
                </div>
                <input
                  id="clinic-whatsapp"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  required
                  value={formatBrPhone(whatsappDigits)}
                  onChange={e => {
                    let d = digitsOnly(e.target.value);
                    if (d.startsWith("55") && d.length > 11) d = d.slice(2);
                    setWhatsappDigits(d.slice(0, 11));
                  }}
                  className="flex-1 min-w-0 px-5 py-4 bg-transparent text-[#0B1F16] placeholder-[#7AA88D] focus:outline-none font-['Space_Grotesk'] text-[15px]"
                  placeholder="(11) 91234-5678"
                />
              </div>
              <p className="mt-2 text-[12px] text-[#7AA88D] font-['Space_Grotesk']">
                Esse será o número que a clínica vai vincular pelo onboarding
                oficial da Meta.
              </p>
            </div>

            <div>
              <p className="block text-[13px] font-['Space_Grotesk'] font-700 text-[#005C41] opacity-70 mb-2 uppercase tracking-wider">
                Essa conta é para:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    hasEditedPlanRef.current = true;
                    setPlan("essencial");
                  }}
                  className={`group relative overflow-hidden rounded-2xl px-5 py-4 border text-left transition-[transform,box-shadow,background-color,border-color] duration-300 active:translate-y-[1px] ${
                    plan === "essencial"
                      ? "border-[#23D996] bg-white shadow-[0_20px_60px_-35px_rgba(2,89,64,0.55)]"
                      : "border-[#025940]/[0.08] bg-white hover:bg-[#F4FBF7] hover:shadow-[0_18px_50px_-38px_rgba(2,89,64,0.35)]"
                  }`}
                >
                  <div
                    className={`pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 ${
                      plan === "essencial"
                        ? "opacity-100"
                        : "group-hover:opacity-60"
                    }`}
                    style={{
                      background:
                        "radial-gradient(600px 180px at 20% 10%, rgba(35,217,150,0.16), transparent 60%), radial-gradient(420px 160px at 90% 90%, rgba(2,89,64,0.10), transparent 55%)",
                    }}
                  />
                  <div className="flex items-start gap-3 sm:flex-col sm:items-center sm:text-center">
                    <div
                      className={`flex-none flex h-12 w-12 items-center justify-center rounded-2xl ring-1 ring-inset transition-colors sm:mx-auto ${
                        plan === "essencial"
                          ? "bg-[#062B1D] text-[#23D996] ring-white/10 shadow-[0_14px_30px_-22px_rgba(6,43,29,0.9)]"
                          : "bg-white text-[#062B1D]/70 ring-[#025940]/10"
                      }`}
                    >
                      <User className="h-5 w-5 shrink-0" strokeWidth={2.2} />
                    </div>
                    <div className="min-w-0 flex-1 sm:flex-none sm:w-full">
                      <div className="font-['Syne'] font-800 text-[#025940] leading-tight tracking-tight">
                        Somente eu
                      </div>
                      <div className="mt-1 text-[12.5px] text-[#005C41] opacity-75 font-['Space_Grotesk'] leading-snug">
                        Ideal para uso individual.
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 sm:hidden">
                    <div className="h-px w-full bg-[#025940]/[0.06]" />
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-[11px] font-800 uppercase tracking-[0.18em] text-[#7AA88D] font-['Space_Grotesk']">
                        Individual
                      </span>
                      <span
                        className={`text-[11px] font-800 uppercase tracking-[0.18em] font-['Space_Grotesk'] ${
                          plan === "essencial"
                            ? "text-[#118C5F]"
                            : "text-[#7AA88D]"
                        }`}
                      >
                        {plan === "essencial" ? "Selecionado" : "Selecionar"}
                      </span>
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hasEditedPlanRef.current = true;
                    setPlan("professional");
                  }}
                  className={`group relative overflow-hidden rounded-2xl px-5 py-4 border text-left transition-[transform,box-shadow,background-color,border-color] duration-300 active:translate-y-[1px] ${
                    plan === "professional"
                      ? "border-[#23D996] bg-white shadow-[0_20px_60px_-35px_rgba(2,89,64,0.55)]"
                      : "border-[#025940]/[0.08] bg-white hover:bg-[#F4FBF7] hover:shadow-[0_18px_50px_-38px_rgba(2,89,64,0.35)]"
                  }`}
                >
                  <div
                    className={`pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 ${
                      plan === "professional"
                        ? "opacity-100"
                        : "group-hover:opacity-60"
                    }`}
                    style={{
                      background:
                        "radial-gradient(600px 180px at 20% 10%, rgba(35,217,150,0.16), transparent 60%), radial-gradient(420px 160px at 90% 90%, rgba(2,89,64,0.10), transparent 55%)",
                    }}
                  />
                  <div className="flex items-start gap-3 sm:flex-col sm:items-center sm:text-center">
                    <div
                      className={`relative flex-none flex h-12 w-12 items-center justify-center rounded-2xl ring-1 ring-inset transition-colors sm:mx-auto ${
                        plan === "professional"
                          ? "bg-[#062B1D] text-[#23D996] ring-white/10 shadow-[0_14px_30px_-22px_rgba(6,43,29,0.9)]"
                          : "bg-white text-[#062B1D]/70 ring-[#025940]/10"
                      }`}
                    >
                      <Users className="h-5 w-5 shrink-0" strokeWidth={2.2} />
                      <span
                        className={`absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-800 font-['Space_Grotesk'] border shadow-sm ${
                          plan === "professional"
                            ? "bg-[#23D996] text-[#062B1D] border-[#23D996]"
                            : "bg-white text-[#062B1D]/70 border-[#025940]/10"
                        }`}
                        aria-label="Até 5 integrantes"
                        title="Até 5 integrantes"
                      >
                        5
                      </span>
                    </div>
                    <div className="min-w-0 flex-1 sm:flex-none sm:w-full">
                      <div className="font-['Syne'] font-800 text-[#025940] leading-tight tracking-tight">
                        Para a minha equipe
                      </div>
                      <div className="mt-1 text-[12.5px] text-[#005C41] opacity-75 font-['Space_Grotesk'] leading-snug">
                        Ideal para clínicas de até 5 integrantes
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 sm:hidden">
                    <div className="h-px w-full bg-[#025940]/[0.06]" />
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-[11px] font-800 uppercase tracking-[0.18em] text-[#7AA88D] font-['Space_Grotesk']">
                        Equipe
                      </span>
                      <span
                        className={`text-[11px] font-800 uppercase tracking-[0.18em] font-['Space_Grotesk'] ${
                          plan === "professional"
                            ? "text-[#118C5F]"
                            : "text-[#7AA88D]"
                        }`}
                      >
                        {plan === "professional" ? "Selecionado" : "Selecionar"}
                      </span>
                    </div>
                  </div>
                </button>
              </div>
              <p className="mt-2 text-[12px] text-[#7AA88D] font-['Space_Grotesk']">
                Não se preocupe, os primeiros 14 dias serão por nossa conta.
              </p>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-red-600 text-sm font-['Space_Grotesk'] font-500"
              >
                {error}
              </motion.div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4.5 rounded-xl bg-[#025940] text-white font-['Syne'] font-700 text-[15px] hover:bg-[#118C5F] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-[0_8px_20px_rgba(2,89,64,0.15)] active:scale-[0.98]"
            >
              {loading ? "Criando..." : "Continuar"}
            </button>
          </form>
        </motion.div>

        <p className="text-center mt-4 text-[11px] text-[#7AA88D] font-['Space_Grotesk'] uppercase tracking-[0.2em] opacity-40">
          Powered by Sinapse Company
        </p>
      </div>
    </div>
  );
}
