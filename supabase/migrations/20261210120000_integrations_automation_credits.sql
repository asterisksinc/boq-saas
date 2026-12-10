-- Provider accounts, credit accounting, and outbound automation.
-- Secrets are encrypted by the API; never put provider tokens in the browser.
-- Prerequisite: 20260925180000_integrations_module.sql must be applied first.
-- Supabase CLI applies migrations in filename order. If running manually in the
-- SQL editor, run that prerequisite file before this file.

-- Standalone SQL-editor safety: create the prerequisite integration tables when
-- the older migration has not been applied yet. These are no-ops when present.
create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  provider text not null check (provider in ('meta_lead_ads','google_ads','custom_website','whatsapp','email','razorpay')),
  name text not null,
  status text not null default 'not_connected' check (status in ('not_connected','connecting','connected','paused','error')),
  config jsonb not null default '{}',
  connected_at timestamptz,
  last_synced_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(workspace_id, provider)
);

create table if not exists public.integration_forms (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  integration_id uuid not null references public.integrations(id) on delete cascade,
  name text not null,
  public_token text not null unique default encode(gen_random_bytes(16), 'hex'),
  campaign_id uuid,
  campaign_name text,
  status text not null default 'active' check (status in ('active','paused','archived')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.integration_form_fields (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.integration_forms(id) on delete cascade,
  name text not null,
  field_type text not null default 'short_answer',
  required boolean not null default false,
  position integer not null default 0,
  config jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.integration_leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  integration_id uuid not null references public.integrations(id) on delete cascade,
  form_id uuid references public.integration_forms(id) on delete set null,
  campaign_id uuid,
  source_provider text not null,
  payload jsonb not null default '{}',
  status text not null default 'delivered',
  error_message text,
  created_at timestamptz not null default now()
);
create table if not exists public.integration_oauth_states (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  integration_id uuid references public.integrations(id) on delete cascade,
  provider text not null,
  state_hash text not null unique,
  redirect_uri text not null,
  expires_at timestamptz not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.credit_accounts (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  balance integer not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  amount integer not null,
  kind text not null check (kind in ('grant','debit','refund','adjustment')),
  channel text,
  reference_id text,
  description text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.automation_deliveries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  integration_id uuid references public.integrations(id) on delete set null,
  channel text not null check (channel in ('whatsapp','email')),
  recipient text not null,
  subject text,
  body text not null,
  event_type text not null,
  reference_id text,
  credits integer not null default 1,
  credit_price_inr numeric(12,2) not null default 1.00,
  provider_cost_inr numeric(12,2) not null default 0.00,
  status text not null default 'pending' check (status in ('pending','sent','failed','skipped')),
  provider_message_id text,
  error_message text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists integration_oauth_states_hash_idx on public.integration_oauth_states(state_hash);
create index if not exists credit_ledger_workspace_created_idx on public.credit_ledger(workspace_id, created_at desc);
create index if not exists automation_deliveries_workspace_created_idx on public.automation_deliveries(workspace_id, created_at desc);

alter table public.integration_oauth_states enable row level security;
alter table public.credit_accounts enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.automation_deliveries enable row level security;

drop policy if exists integration_oauth_states_member on public.integration_oauth_states;
create policy integration_oauth_states_member on public.integration_oauth_states for all using (public.is_workspace_member(workspace_id));
drop policy if exists credit_accounts_member on public.credit_accounts;
create policy credit_accounts_member on public.credit_accounts for select using (public.is_workspace_member(workspace_id));
drop policy if exists credit_ledger_member on public.credit_ledger;
create policy credit_ledger_member on public.credit_ledger for select using (public.is_workspace_member(workspace_id));
drop policy if exists automation_deliveries_member on public.automation_deliveries;
create policy automation_deliveries_member on public.automation_deliveries for select using (public.is_workspace_member(workspace_id));

grant select, insert, update, delete on public.integration_oauth_states to authenticated;
grant select on public.credit_accounts, public.credit_ledger, public.automation_deliveries to authenticated;

create or replace function public.apply_credit_ledger() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.credit_accounts(workspace_id, balance) values (new.workspace_id, greatest(new.amount, 0))
  on conflict (workspace_id) do update set balance = greatest(credit_accounts.balance + new.amount, 0), updated_at = now();
  return new;
end;
$$;
drop trigger if exists credit_ledger_apply on public.credit_ledger;
create trigger credit_ledger_apply after insert on public.credit_ledger for each row execute procedure public.apply_credit_ledger();

create or replace function public.consume_credits(p_workspace_id uuid, p_amount integer, p_channel text, p_reference_id text, p_description text)
returns integer language plpgsql security definer set search_path = public as $$
declare remaining integer;
begin
  insert into public.credit_accounts(workspace_id, balance) values (p_workspace_id, 0) on conflict do nothing;
  update public.credit_accounts set balance = balance - p_amount, updated_at = now() where workspace_id = p_workspace_id and balance >= p_amount returning balance into remaining;
  if remaining is null then raise exception 'INSUFFICIENT_CREDITS'; end if;
  insert into public.credit_ledger(workspace_id, amount, kind, channel, reference_id, description) values (p_workspace_id, -p_amount, 'debit', p_channel, p_reference_id, p_description);
  return remaining;
end;
$$;
grant execute on function public.consume_credits(uuid, integer, text, text, text) to authenticated;
