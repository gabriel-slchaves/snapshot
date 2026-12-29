create table if not exists public.billing_customers (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  provider text not null,
  provider_customer_id text not null,
  external_reference text,
  name text not null,
  email text,
  phone text,
  tax_id text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (clinic_id, provider),
  unique (provider, provider_customer_id)
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  provider text not null,
  provider_customer_id text,
  provider_subscription_id text,
  provider_checkout_session_id text,
  plan_id text,
  desired_plan_key text,
  status text not null,
  billing_type text,
  cycle text,
  amount_brl numeric(12,2),
  next_due_date date,
  current_period_start timestamptz,
  current_period_end timestamptz,
  trial_ends_at timestamptz,
  cancelled_at timestamptz,
  cancel_at_cycle_end boolean not null default false,
  cancel_renewal_requested_at timestamptz,
  provider_status text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (provider, provider_subscription_id)
);

create table if not exists public.billing_invoices (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  provider text not null,
  provider_invoice_id text not null,
  provider_subscription_id text,
  status text not null,
  amount_brl numeric(12,2),
  due_date date,
  paid_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (provider, provider_invoice_id)
);

create table if not exists public.billing_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_event_id text not null,
  event_type text not null,
  clinic_id uuid references public.clinics(id) on delete set null,
  provider_customer_id text,
  provider_subscription_id text,
  provider_invoice_id text,
  external_reference text,
  normalized_status text,
  occurred_at timestamptz not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  unique (provider, provider_event_id)
);

create table if not exists public.clinic_entitlements (
  clinic_id uuid primary key references public.clinics(id) on delete cascade,
  plan_key text not null,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  status text not null,
  max_doctors integer not null default 0,
  max_secretaries integer not null default 0,
  max_patients integer not null default 0,
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.billing_customers enable row level security;
alter table public.subscriptions enable row level security;
alter table public.billing_invoices enable row level security;
alter table public.billing_events enable row level security;
alter table public.clinic_entitlements enable row level security;
