-- Append-only, tamper-evident audit trail.
-- The application may insert rows, but PostgreSQL rejects update, delete and
-- truncate operations. Each clinic has an independently serialized hash chain.

create extension if not exists pgcrypto;

create table audit_log (
  sequence bigint generated always as identity unique,
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid,
  actor_id text,
  actor_type text not null
    check (actor_type in ('user', 'system', 'anonymous', 'provider')),
  domain text not null
    check (domain in ('auth', 'team', 'integrations', 'scheduling', 'agent', 'finance')),
  action text not null
    check (
      char_length(action) between 1 and 100
      and action ~ '^[a-z0-9]([a-z0-9._-]*[a-z0-9])?$'
    ),
  outcome text not null
    check (outcome in ('success', 'failure', 'denied')),
  target_type text
    check (char_length(target_type) <= 100),
  target_id text
    check (char_length(target_id) <= 200),
  request_id text not null
    check (char_length(request_id) between 1 and 200),
  idempotency_key text
    check (char_length(idempotency_key) <= 300),
  metadata jsonb not null default '{}'::jsonb
    check (
      jsonb_typeof(metadata) = 'object'
      and octet_length(convert_to(metadata::text, 'UTF8')) <= 16384
    ),
  previous_hash text,
  event_hash text not null,
  created_at timestamptz not null default now()
);

create unique index audit_log_idempotency_key_idx
  on audit_log (idempotency_key)
  where idempotency_key is not null;

create index audit_log_clinic_sequence_idx
  on audit_log (clinic_id, sequence desc);

create index audit_log_domain_created_at_idx
  on audit_log (domain, created_at desc);

create index audit_log_actor_created_at_idx
  on audit_log (actor_id, created_at desc);

create or replace function audit_log_prepare_insert()
returns trigger
language plpgsql
as $$
begin
  perform pg_advisory_xact_lock(
    hashtextextended(coalesce(new.clinic_id::text, 'system'), 0)
  );

  select event_hash
    into new.previous_hash
    from audit_log
   where clinic_id is not distinct from new.clinic_id
   order by sequence desc
   limit 1;

  new.event_hash := lower(
    encode(
      digest(
        convert_to(
          jsonb_build_object(
            'sequence', new.sequence,
            'id', new.id,
            'clinicId', new.clinic_id,
            'actorId', new.actor_id,
            'actorType', new.actor_type,
            'domain', new.domain,
            'action', new.action,
            'outcome', new.outcome,
            'targetType', new.target_type,
            'targetId', new.target_id,
            'requestId', new.request_id,
            'idempotencyKey', new.idempotency_key,
            'metadata', new.metadata,
            'previousHash', new.previous_hash,
            'createdAt', extract(epoch from new.created_at)::text
          )::text,
          'UTF8'
        ),
        'sha256'
      ),
      'hex'
    )
  );

  return new;
end;
$$;

create trigger audit_log_prepare_insert_trigger
before insert on audit_log
for each row execute function audit_log_prepare_insert();

create or replace function audit_log_reject_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit log is append-only'
    using errcode = '55000';
end;
$$;

create trigger audit_log_reject_update_delete_trigger
before update or delete on audit_log
for each row execute function audit_log_reject_mutation();

create trigger audit_log_reject_truncate_trigger
before truncate on audit_log
for each statement execute function audit_log_reject_mutation();
