import { ShieldCheck } from "lucide-react";

export default function SecurityOverview() {
  return (
    <section className="space-y-4" aria-labelledby="security-overview-title">
      <div className="flex items-center gap-3">
        <span className="size-11 rounded-2xl bg-[var(--cc-theme-accent-soft)] border border-[color:var(--cc-theme-card-border)] flex items-center justify-center text-[var(--cc-theme-accent)]">
          <ShieldCheck className="size-5" strokeWidth={2.4} />
        </span>
        <div>
          <h2
            id="security-overview-title"
            className="text-2xl font-900 font-['Syne'] tracking-tight"
          >
            Segurança
          </h2>
          <p className="mt-1 text-[13px] text-[var(--cc-theme-muted)] font-['Space_Grotesk'] font-600">
            Controles verificados no ambiente atual.
          </p>
        </div>
      </div>

      <article className="cc-glass-card rounded-3xl p-6 text-[var(--cc-theme-fg)] flex items-start justify-between gap-4">
        <div className="flex gap-3">
          <span aria-hidden="true" className="text-[var(--cc-theme-accent)]">
            <ShieldCheck className="size-5" strokeWidth={2.4} />
          </span>
          <div>
            <h3 className="text-[14px] font-900 font-['Syne']">
              Sessão e requisições
            </h3>
            <p className="mt-1 text-[12px] text-[var(--cc-theme-muted)] font-['Space_Grotesk'] font-600">
              Sessões revogáveis, cookies protegidos e validação de origem e
              CSRF nas alterações.
            </p>
          </div>
        </div>
        <span className="shrink-0 px-3 py-1 rounded-full border bg-[var(--cc-theme-accent-soft)] border-[color:var(--cc-theme-accent)] text-[var(--cc-theme-accent)] text-[11px] font-900 uppercase tracking-[0.14em] font-['Space_Grotesk']">
          Implementado
        </span>
      </article>
    </section>
  );
}
