-- MedCortex v1 / OpenSpec 5.1
-- Versiona e normaliza a máquina de estados do onboarding.

alter table clinics
  add column if not exists onboarding_version integer;

update clinics
set onboarding_version = 1
where onboarding_version is null
   or onboarding_version <> 1;

update clinics
set onboarding_step = case
  when onboarding_completed_at is not null then 8
  else greatest(1, least(8, coalesce(onboarding_step, 1)))
end;

alter table clinics
  alter column onboarding_version set default 1,
  alter column onboarding_version set not null,
  alter column onboarding_step set default 1,
  alter column onboarding_step set not null;

alter table clinics
  drop constraint if exists clinics_onboarding_version_check,
  drop constraint if exists clinics_onboarding_step_check;

alter table clinics
  add constraint clinics_onboarding_version_check
    check (onboarding_version = 1),
  add constraint clinics_onboarding_step_check
    check (onboarding_step between 1 and 8);
