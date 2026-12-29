-- Completed scheduling command evidence for atomic idempotent mutations.

create unique index if not exists appointments_id_clinic_idx
  on appointments (id, clinic_id);

create table scheduling_commands (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id) on delete restrict,
  actor_type text not null
    check (actor_type in ('user', 'agent', 'system')),
  actor_id text not null
    check (
      char_length(actor_id) between 1 and 128
      and actor_id = btrim(actor_id)
    ),
  channel text not null
    check (channel in ('dashboard', 'agenda', 'chat', 'whatsapp', 'api')),
  idempotency_key text not null
    check (
      char_length(idempotency_key) between 1 and 256
      and idempotency_key = btrim(idempotency_key)
    ),
  command_name text not null
    check (command_name in ('schedule', 'confirm', 'reschedule', 'cancel')),
  request_hash text not null
    check (
      char_length(request_hash) = 64
      and request_hash ~ '^[0-9a-f]{64}$'
    ),
  result_appointment_id uuid not null,
  snapshot_patient_id uuid,
  snapshot_professional_id uuid,
  snapshot_service_id uuid,
  snapshot_starts_at timestamptz not null,
  snapshot_ends_at timestamptz,
  snapshot_status text not null
    check (snapshot_status in ('scheduled', 'confirmed', 'completed', 'canceled')),
  snapshot_appointment_type text
    check (
      snapshot_appointment_type is null
      or (
        char_length(snapshot_appointment_type) between 1 and 100
        and snapshot_appointment_type = btrim(snapshot_appointment_type)
      )
    ),
  completed_at timestamptz not null default now(),
  constraint scheduling_commands_idempotency_scope_unique
    unique (clinic_id, actor_type, actor_id, idempotency_key),
  constraint scheduling_commands_result_same_clinic_fk
    foreign key (result_appointment_id, clinic_id)
    references appointments (id, clinic_id)
    on delete restrict,
  constraint scheduling_commands_snapshot_interval_valid
    check (
      snapshot_ends_at is null
      or (
        snapshot_ends_at > snapshot_starts_at
        and snapshot_ends_at - snapshot_starts_at
          between interval '5 minutes' and interval '600 minutes'
      )
    )
);

create index scheduling_commands_appointment_idx
  on scheduling_commands (clinic_id, result_appointment_id);

create index scheduling_commands_completed_idx
  on scheduling_commands (clinic_id, completed_at desc);

create or replace function scheduling_commands_reject_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'scheduling commands are immutable'
    using errcode = '55000';
end;
$$;

create trigger scheduling_commands_reject_update_delete_trigger
before update or delete on scheduling_commands
for each row execute function scheduling_commands_reject_mutation();

create trigger scheduling_commands_reject_truncate_trigger
before truncate on scheduling_commands
for each statement execute function scheduling_commands_reject_mutation();

comment on table scheduling_commands is
  'Immutable completed idempotent scheduling commands. The command claim, '
  'appointment mutation and evidence insert commit in one transaction.';

comment on column scheduling_commands.request_hash is
  'SHA-256 digest of the canonical request. Raw request text is not stored.';

comment on column scheduling_commands.snapshot_patient_id is
  'Privacy-minimal replay snapshot: identifiers and scheduling fields only; '
  'no notes, reasons, names, messages, auth data or provider payloads.';
