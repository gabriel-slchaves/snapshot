alter table if exists public.billing_customers
  add column if not exists holder_name text,
  add column if not exists postal_code text,
  add column if not exists address_number text,
  add column if not exists address_complement text;

alter table if exists public.subscriptions
  add column if not exists trial_started_at timestamptz,
  add column if not exists payment_method_type text,
  add column if not exists card_brand text,
  add column if not exists card_last4 text,
  add column if not exists payment_method_updated_at timestamptz;

alter table if exists public.billing_invoices
  add column if not exists billing_type text,
  add column if not exists original_due_date date,
  add column if not exists invoice_url text,
  add column if not exists bank_slip_url text,
  add column if not exists transaction_receipt_url text,
  add column if not exists pix_payload text,
  add column if not exists pix_encoded_image text;
