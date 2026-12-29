-- Keep MedCortex subscription billing separate from the clinic operational
-- finance domain, including in the immutable audit taxonomy.

alter table audit_log
  drop constraint if exists audit_log_domain_check;

alter table audit_log
  add constraint audit_log_domain_check
  check (
    domain in (
      'auth',
      'team',
      'integrations',
      'scheduling',
      'agent',
      'finance',
      'billing'
    )
  );
