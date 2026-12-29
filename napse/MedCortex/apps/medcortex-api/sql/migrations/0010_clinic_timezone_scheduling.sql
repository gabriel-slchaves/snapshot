-- Agenda: persist the clinic IANA timezone used by backend scheduling rules.
alter table clinics
  add column if not exists timezone text not null default 'America/Sao_Paulo';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'clinics_timezone_nonblank'
      and conrelid = 'clinics'::regclass
  ) then
    alter table clinics
      add constraint clinics_timezone_nonblank
      check (length(trim(timezone)) > 0);
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'appointments_status_allowed'
      and conrelid = 'appointments'::regclass
  ) then
    alter table appointments
      add constraint appointments_status_allowed
      check (status in ('scheduled', 'confirmed', 'completed', 'canceled'))
      not valid;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'appointments_interval_valid'
      and conrelid = 'appointments'::regclass
  ) then
    alter table appointments
      add constraint appointments_interval_valid
      check (
        ends_at is null
        or (
          ends_at > starts_at
          and ends_at - starts_at between interval '5 minutes' and interval '600 minutes'
        )
      )
      not valid;
  end if;
end
$$;
