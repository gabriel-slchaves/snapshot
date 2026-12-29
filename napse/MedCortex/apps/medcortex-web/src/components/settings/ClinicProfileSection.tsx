import { Input } from "@/components/ui/input";
import type { ClinicProfileDraft } from "@/lib/clinicProfile";
import { Building2 } from "lucide-react";

const FIELD_CLASS_NAME =
  "h-12 rounded-2xl border-[color:var(--cc-theme-card-border)] bg-[var(--cc-theme-card)] px-4 text-[14px] font-['Space_Grotesk'] font-600 text-[var(--cc-theme-fg)]";

function FieldLabel({
  children,
  htmlFor,
  required = false,
}: {
  children: React.ReactNode;
  htmlFor: string;
  required?: boolean;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-[11px] font-900 uppercase tracking-[0.18em] text-[var(--cc-theme-muted)] font-['Space_Grotesk']"
    >
      {children}
      {required ? <span aria-hidden="true"> *</span> : null}
    </label>
  );
}

export default function ClinicProfileSection({
  profile,
  onChange,
  loading,
  saving,
}: {
  profile: ClinicProfileDraft;
  onChange: (profile: ClinicProfileDraft) => void;
  loading: boolean;
  saving: boolean;
}) {
  const disabled = loading || saving;
  const updateField = <Key extends keyof ClinicProfileDraft>(
    key: Key,
    value: ClinicProfileDraft[Key]
  ) => {
    onChange({ ...profile, [key]: value });
  };

  return (
    <section className="space-y-6" aria-labelledby="clinic-profile-title">
      <div className="flex items-center gap-3">
        <span className="size-11 rounded-2xl bg-[var(--cc-theme-accent-soft)] border border-[color:var(--cc-theme-card-border)] flex items-center justify-center text-[var(--cc-theme-accent)]">
          <Building2 className="size-5" strokeWidth={2.4} />
        </span>
        <div>
          <h2
            id="clinic-profile-title"
            className="text-2xl font-900 font-['Syne'] tracking-tight"
          >
            Perfil da clínica
          </h2>
          <p className="mt-1 text-[13px] text-[var(--cc-theme-muted)] font-['Space_Grotesk'] font-600">
            Identificação e contato usados na operação da clínica.
          </p>
        </div>
      </div>

      {loading ? (
        <div
          role="status"
          className="cc-glass-card rounded-3xl p-6 text-[13px] text-[var(--cc-theme-muted)] font-['Space_Grotesk'] font-700"
        >
          Carregando dados da clínica…
        </div>
      ) : (
        <div className="cc-glass-card rounded-3xl p-6 md:p-7 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2 space-y-2">
            <FieldLabel htmlFor="clinic-profile-name" required>
              Nome da clínica
            </FieldLabel>
            <Input
              id="clinic-profile-name"
              value={profile.name}
              onChange={event => updateField("name", event.target.value)}
              autoComplete="organization"
              className={FIELD_CLASS_NAME}
              disabled={disabled}
              aria-required="true"
            />
          </div>

          <div className="md:col-span-2 space-y-2">
            <FieldLabel htmlFor="clinic-profile-address">Endereço</FieldLabel>
            <Input
              id="clinic-profile-address"
              value={profile.address}
              onChange={event => updateField("address", event.target.value)}
              autoComplete="street-address"
              className={FIELD_CLASS_NAME}
              disabled={disabled}
            />
          </div>

          <div className="space-y-2">
            <FieldLabel htmlFor="clinic-profile-city">Cidade</FieldLabel>
            <Input
              id="clinic-profile-city"
              value={profile.city}
              onChange={event => updateField("city", event.target.value)}
              autoComplete="address-level2"
              className={FIELD_CLASS_NAME}
              disabled={disabled}
            />
          </div>

          <div className="space-y-2">
            <FieldLabel htmlFor="clinic-profile-state">UF</FieldLabel>
            <Input
              id="clinic-profile-state"
              value={profile.state}
              onChange={event =>
                updateField(
                  "state",
                  event.target.value.toUpperCase().slice(0, 2)
                )
              }
              autoComplete="address-level1"
              className={FIELD_CLASS_NAME}
              disabled={disabled}
              maxLength={2}
            />
          </div>

          <div className="md:col-span-2 space-y-2">
            <FieldLabel htmlFor="clinic-profile-phone">Telefone</FieldLabel>
            <Input
              id="clinic-profile-phone"
              type="tel"
              value={profile.phone}
              onChange={event => updateField("phone", event.target.value)}
              autoComplete="tel"
              inputMode="tel"
              className={FIELD_CLASS_NAME}
              disabled={disabled}
            />
          </div>
        </div>
      )}
    </section>
  );
}
