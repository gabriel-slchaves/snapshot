import { THEME_OPTIONS } from "@/components/theme/themeOptions";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";
import { CheckCircle2, Palette } from "lucide-react";

export default function ThemeSelector() {
  const { theme, setTheme, switchable } = useTheme();

  return (
    <section className="space-y-6" aria-labelledby="appearance-title">
      <div className="flex items-center gap-3">
        <span className="size-11 rounded-2xl bg-[var(--cc-theme-accent-soft)] border border-[color:var(--cc-theme-card-border)] flex items-center justify-center text-[var(--cc-theme-accent)]">
          <Palette className="size-5" strokeWidth={2.4} />
        </span>
        <div>
          <h2
            id="appearance-title"
            className="text-2xl font-900 font-['Syne'] tracking-tight"
          >
            Aparência
          </h2>
          <p className="mt-1 text-[13px] text-[var(--cc-theme-muted)] font-['Space_Grotesk'] font-600">
            Escolha entre Claro, Escuro e Verde floresta.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {THEME_OPTIONS.map(option => {
          const selected = theme === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setTheme?.(option.id)}
              disabled={!switchable || !setTheme}
              className={cn(
                "cc-glass-card rounded-3xl p-5 text-left transition-all hover:-translate-y-0.5 active:translate-y-0",
                "disabled:opacity-60 disabled:cursor-not-allowed",
                selected && "ring-2 ring-[color:var(--cc-theme-accent)]"
              )}
              aria-pressed={selected}
            >
              <div className="flex items-start justify-between gap-4 text-[var(--cc-theme-fg)]">
                <div>
                  <p className="text-[14px] font-900 font-['Syne']">
                    {option.name}
                  </p>
                  <p className="mt-1 text-[12px] text-[var(--cc-theme-muted)] font-['Space_Grotesk'] font-600">
                    {option.description}
                  </p>
                </div>
                {selected ? (
                  <span className="size-8 rounded-full bg-[var(--cc-theme-accent-soft)] border border-[color:var(--cc-theme-accent)] flex items-center justify-center text-[var(--cc-theme-accent)]">
                    <CheckCircle2 className="size-4" strokeWidth={2.4} />
                  </span>
                ) : null}
              </div>
              <div
                className="mt-5 h-12 rounded-2xl border border-[color:var(--cc-theme-card-border)]"
                style={{ backgroundColor: option.swatch }}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
