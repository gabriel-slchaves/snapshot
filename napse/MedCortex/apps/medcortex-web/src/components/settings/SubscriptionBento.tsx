import { CreditCard } from "lucide-react";

export default function SubscriptionBento({
  loading,
  planName,
  subscriptionStatus,
  subscriptionSummary,
  monthlyPatientsValue,
  monthlyPatientsMeta,
  monthlyPatientsProgress,
  monthlyPatientsUnlimited,
  onManageBilling,
  billingAvailable,
}: {
  loading: boolean;
  planName: string;
  subscriptionStatus: string;
  subscriptionSummary: string;
  monthlyPatientsValue: string;
  monthlyPatientsMeta: string;
  monthlyPatientsProgress: number | null;
  monthlyPatientsUnlimited?: boolean;
  onManageBilling: () => void;
  billingAvailable: boolean;
}) {
  const patientsProgress = monthlyPatientsUnlimited
    ? 100
    : Math.max(0, Math.min(100, monthlyPatientsProgress ?? 0));
  const showPatientsTick = !monthlyPatientsUnlimited && patientsProgress > 0;

  return (
    <section
      className="space-y-6"
      aria-labelledby="subscription-overview-title"
    >
      <div className="flex items-center gap-3">
        <span className="size-11 rounded-2xl bg-[var(--cc-theme-accent-soft)] border border-[color:var(--cc-theme-card-border)] flex items-center justify-center text-[var(--cc-theme-accent)]">
          <CreditCard className="size-5" strokeWidth={2.4} />
        </span>
        <div>
          <h2
            id="subscription-overview-title"
            className="text-2xl font-900 font-['Syne'] tracking-tight"
          >
            Assinatura
          </h2>
          <p className="mt-1 text-[13px] text-[var(--cc-theme-muted)] font-['Space_Grotesk'] font-600">
            Plano e limites da assinatura MedCortex.
          </p>
        </div>
      </div>

      <div className="cc-glass-card rounded-3xl p-7 md:p-8 flex flex-col justify-between overflow-hidden relative group text-[var(--cc-theme-fg)]">
        <div className="absolute -right-10 -top-10 w-60 h-60 bg-[var(--cc-theme-accent-soft)] rounded-full blur-3xl group-hover:opacity-80 transition-opacity" />

        <div className="relative z-10">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-900 uppercase tracking-[0.28em] font-['Space_Grotesk'] text-[var(--cc-theme-accent)] opacity-80">
                Assinatura atual
              </p>
              <h3 className="mt-3 text-3xl md:text-4xl font-900 font-['Syne'] tracking-tight">
                {loading ? "Carregando assinatura…" : planName || "Plano não definido"}
              </h3>
              {subscriptionSummary ? (
                <p className="mt-3 text-sm text-[var(--cc-theme-muted)] font-['Space_Grotesk'] font-600">
                  {subscriptionSummary}
                </p>
              ) : null}
            </div>
            {!loading && subscriptionStatus ? (
              <span className="shrink-0 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--cc-theme-accent-soft)] border border-[color:var(--cc-theme-accent)] text-[var(--cc-theme-accent)] text-[11px] font-900 uppercase tracking-[0.14em] font-['Space_Grotesk']">
                {subscriptionStatus}
              </span>
            ) : null}
          </div>

          <div className="mt-8 space-y-5">
            <div>
              <div className="text-[12px] font-700 font-['Space_Grotesk'] text-[var(--cc-theme-muted)]">
                Limite de pacientes
              </div>
              <div className="mt-3 flex items-center gap-3">
                <div
                  className="flex-1 h-2.5 rounded-full border border-[color:var(--cc-theme-card-border)] overflow-hidden"
                  style={{ background: "var(--cc-theme-card-border)" }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${patientsProgress}%`,
                      minWidth: showPatientsTick ? "0.625rem" : "0px",
                      background: monthlyPatientsUnlimited
                        ? "linear-gradient(90deg, var(--cc-theme-accent) 0%, var(--cc-theme-accent-soft) 100%)"
                        : "var(--cc-theme-accent)",
                    }}
                  />
                </div>
                <span className="min-w-[56px] text-right text-[13px] font-900 font-['Space_Grotesk'] text-[var(--cc-theme-accent)]">
                  {monthlyPatientsValue}
                </span>
              </div>
              <p className="mt-2 text-[11px] text-[var(--cc-theme-muted)] font-['Space_Grotesk'] font-600">
                {monthlyPatientsMeta}
              </p>
            </div>

          </div>
        </div>

        <div className="relative z-10 mt-8 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onManageBilling}
            disabled={!billingAvailable}
            className="cc-glass-solid px-5 py-3 rounded-2xl text-sm font-900 font-['Syne'] text-[var(--cc-theme-fg)] hover:brightness-110 transition-all disabled:cursor-not-allowed disabled:opacity-60"
          >
            {billingAvailable
              ? "Gerenciar assinatura"
              : "Assinatura indisponível"}
          </button>
        </div>
      </div>

    </section>
  );
}
