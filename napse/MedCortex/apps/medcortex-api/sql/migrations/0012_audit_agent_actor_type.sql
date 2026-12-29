alter table audit_log
  drop constraint if exists audit_log_actor_type_check;

alter table audit_log
  add constraint audit_log_actor_type_check
  check (
    actor_type in ('user', 'system', 'anonymous', 'provider', 'agent')
  )
  not valid;

alter table audit_log
  validate constraint audit_log_actor_type_check;
