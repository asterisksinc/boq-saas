-- Production Audit, Security, Multi-Tenancy, Expenses, Payments, Vendor Catalog & Admin Migration
-- Forward-only, idempotent migration preserving all existing customer data.

-- ============================================================================
-- 1. Sync authoritative app_metadata.role = 'client' for verified portal clients
-- ============================================================================
update auth.users u
set raw_app_meta_data = coalesce(u.raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', 'client')
where exists (
  select 1 from public.client_project_access cpa where cpa.user_id = u.id
)
and not exists (
  select 1 from public.workspace_memberships wm where wm.user_id = u.id and wm.status = 'active'
)
and coalesce(u.raw_app_meta_data ->> 'role', '') = '';

-- ============================================================================
-- 2. Repair save_invoice RPC regression (restoring extended invoice & item fields)
-- ============================================================================
create or replace function public.save_invoice(p_invoice jsonb, p_items jsonb, p_invoice_id uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := (select auth.uid());
  v_requested_wid uuid := nullif(p_invoice ->> 'workspaceId', '')::uuid;
  v_workspace_id uuid;
  v_role text;
  v_currency varchar(3);
  v_invoice_id uuid;
  v_subtotal numeric(18,2);
  v_tax_rate numeric(7,4);
  v_tax numeric(18,2);
  v_total numeric(18,2);
  v_has_item_taxes boolean := false;
begin
  if v_requested_wid is not null then
    select m.workspace_id, m.role, w.currency into v_workspace_id, v_role, v_currency
    from public.workspace_memberships m
    join public.workspaces w on w.id = m.workspace_id
    where m.user_id = v_user_id
      and m.workspace_id = v_requested_wid
      and m.status = 'active'
      and w.status = 'active'
    limit 1;
  else
    select m.workspace_id, m.role, w.currency into v_workspace_id, v_role, v_currency
    from public.workspace_memberships m
    join public.workspaces w on w.id = m.workspace_id
    where m.user_id = v_user_id
      and m.status = 'active'
      and w.status = 'active'
    order by m.joined_at
    limit 1;
  end if;

  if v_workspace_id is null then raise exception 'workspace membership required'; end if;
  if v_role not in ('owner','admin','member') then raise exception 'invoice write forbidden'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 200 then
    raise exception 'invoice items required';
  end if;

  select round(sum((item ->> 'quantity')::numeric * (item ->> 'rate')::numeric), 2)
  into v_subtotal
  from jsonb_array_elements(p_items) item;

  v_tax_rate := coalesce((p_invoice ->> 'taxRate')::numeric, 18);
  if v_subtotal is null or v_subtotal < 0 or v_tax_rate < 0 or v_tax_rate > 100 then
    raise exception 'invalid invoice totals';
  end if;

  select exists(
    select 1 from jsonb_array_elements(p_items) item
    where item ? 'taxRate' or item ? 'taxAmount'
  ) into v_has_item_taxes;

  if v_has_item_taxes then
    select round(sum(
      coalesce(
        (item ->> 'taxAmount')::numeric,
        round(((item ->> 'quantity')::numeric * (item ->> 'rate')::numeric) * coalesce((item ->> 'taxRate')::numeric, v_tax_rate) / 100, 2)
      )
    ), 2)
    into v_tax from jsonb_array_elements(p_items) item;
  else
    v_tax := round(v_subtotal * v_tax_rate / 100, 2);
  end if;

  v_total := v_subtotal + coalesce(v_tax, 0);

  if p_invoice_id is null then
    insert into public.invoices(
      workspace_id, document_type, manual_number, client_id, client_name, billing_address,
      project_id, project_name, issue_date, due_date, milestone, reference, additional_notes, bank_details,
      tax_rate, subtotal, tax_amount, total_amount, currency, status,
      eway_bill_number, place_of_supply, place_of_supply_code, ship_to_name, ship_to_address,
      buyer_gstin, terms_and_conditions, organization_snapshot,
      created_by, updated_by
    ) values (
      v_workspace_id,
      p_invoice ->> 'type',
      nullif(p_invoice ->> 'invoiceNumber', ''),
      nullif(p_invoice ->> 'clientId', '')::uuid,
      p_invoice ->> 'clientName',
      p_invoice -> 'billingAddress',
      nullif(p_invoice ->> 'projectId', '')::uuid,
      p_invoice ->> 'projectName',
      coalesce(nullif(p_invoice ->> 'issueDate', '')::date, current_date),
      coalesce(nullif(p_invoice ->> 'dueDate', '')::date, current_date + 15),
      p_invoice ->> 'milestone',
      nullif(p_invoice ->> 'reference', ''),
      nullif(p_invoice ->> 'additionalNotes', ''),
      p_invoice -> 'bankDetails',
      v_tax_rate, v_subtotal, coalesce(v_tax, 0), v_total, coalesce(nullif(p_invoice ->> 'currency', ''), v_currency),
      coalesce(nullif(p_invoice ->> 'status', ''), 'draft'),
      nullif(p_invoice ->> 'ewayBillNumber', ''),
      nullif(p_invoice ->> 'placeOfSupply', ''),
      nullif(p_invoice ->> 'placeOfSupplyCode', ''),
      nullif(p_invoice ->> 'shipToName', ''),
      p_invoice -> 'shipToAddress',
      nullif(p_invoice ->> 'buyerGstin', ''),
      nullif(p_invoice ->> 'termsAndConditions', ''),
      p_invoice -> 'organizationSnapshot',
      v_user_id, v_user_id
    ) returning id into v_invoice_id;
  else
    select i.id into v_invoice_id from public.invoices i
    where i.id = p_invoice_id and i.workspace_id = v_workspace_id and i.archived_at is null for update;
    if v_invoice_id is null then raise exception 'invoice not found'; end if;
    if exists (select 1 from public.invoices i where i.id = v_invoice_id and i.status in ('paid','void')) then
      raise exception 'locked invoice cannot be edited';
    end if;
    if exists (select 1 from public.invoices i where i.id = v_invoice_id and i.total_paid > v_total) then
      raise exception 'total cannot be below recorded payments';
    end if;
    if exists (select 1 from public.invoices i where i.id = v_invoice_id and i.total_paid > 0 and i.document_type <> (p_invoice ->> 'type')) then
      raise exception 'document type cannot change after payment';
    end if;

    update public.invoices set
      document_type = coalesce(nullif(p_invoice ->> 'type', ''), document_type),
      manual_number = nullif(p_invoice ->> 'invoiceNumber', ''),
      client_id = nullif(p_invoice ->> 'clientId', '')::uuid,
      client_name = coalesce(nullif(p_invoice ->> 'clientName', ''), client_name),
      billing_address = coalesce(p_invoice -> 'billingAddress', billing_address),
      project_id = nullif(p_invoice ->> 'projectId', '')::uuid,
      project_name = p_invoice ->> 'projectName',
      issue_date = coalesce(nullif(p_invoice ->> 'issueDate', '')::date, issue_date),
      due_date = coalesce(nullif(p_invoice ->> 'dueDate', '')::date, due_date),
      milestone = p_invoice ->> 'milestone',
      reference = nullif(p_invoice ->> 'reference', ''),
      additional_notes = nullif(p_invoice ->> 'additionalNotes', ''),
      bank_details = p_invoice -> 'bankDetails',
      tax_rate = v_tax_rate,
      subtotal = v_subtotal,
      tax_amount = coalesce(v_tax, 0),
      total_amount = v_total,
      status = coalesce(nullif(p_invoice ->> 'status', ''), status),
      eway_bill_number = nullif(p_invoice ->> 'ewayBillNumber', ''),
      place_of_supply = nullif(p_invoice ->> 'placeOfSupply', ''),
      place_of_supply_code = nullif(p_invoice ->> 'placeOfSupplyCode', ''),
      ship_to_name = nullif(p_invoice ->> 'shipToName', ''),
      ship_to_address = p_invoice -> 'shipToAddress',
      buyer_gstin = nullif(p_invoice ->> 'buyerGstin', ''),
      terms_and_conditions = nullif(p_invoice ->> 'termsAndConditions', ''),
      organization_snapshot = coalesce(p_invoice -> 'organizationSnapshot', organization_snapshot),
      updated_by = v_user_id
    where id = v_invoice_id;

    delete from public.invoice_items where invoice_id = v_invoice_id;
  end if;

  insert into public.invoice_items(
    invoice_id, workspace_id, position, description, quantity, rate,
    hsn_sac_code, unit, tax_rate, tax_amount, taxable_amount
  )
  select
    v_invoice_id,
    v_workspace_id,
    ordinal::integer,
    item ->> 'description',
    (item ->> 'quantity')::numeric,
    (item ->> 'rate')::numeric,
    nullif(item ->> 'hsnSacCode', ''),
    coalesce(nullif(item ->> 'unit', ''), 'NOS'),
    coalesce((item ->> 'taxRate')::numeric, v_tax_rate),
    round(coalesce(
      (item ->> 'taxAmount')::numeric,
      ((item ->> 'quantity')::numeric * (item ->> 'rate')::numeric * coalesce((item ->> 'taxRate')::numeric, v_tax_rate) / 100)
    ), 2),
    round((item ->> 'quantity')::numeric * (item ->> 'rate')::numeric, 2)
  from jsonb_array_elements(p_items) with ordinality as rows(item, ordinal);

  return v_invoice_id;
end;
$$;

revoke all on function public.save_invoice(jsonb,jsonb,uuid) from public;
grant execute on function public.save_invoice(jsonb,jsonb,uuid) to authenticated;

-- ============================================================================
-- 3. Extend invoice_payments + Atomic Payment Helpers & Counters
-- ============================================================================
create table if not exists public.workspace_payment_counters (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  last_seq integer not null default 0
);

create or replace function public.next_payment_code(p_workspace_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_next integer;
begin
  insert into public.workspace_payment_counters(workspace_id, last_seq)
  values (p_workspace_id, 1)
  on conflict (workspace_id)
  do update set last_seq = public.workspace_payment_counters.last_seq + 1
  returning last_seq into v_next;

  return 'PAY-' || lpad(v_next::text, 5, '0');
end;
$$;

alter table public.invoice_payments
  add column if not exists payment_code text,
  add column if not exists purpose text,
  add column if not exists boq_reference text,
  add column if not exists receipt_path text,
  add column if not exists receipt_name text,
  add column if not exists receipt_mime text,
  add column if not exists receipt_size bigint,
  add column if not exists updated_by uuid references auth.users(id),
  add column if not exists updated_at timestamptz not null default now();

create index if not exists invoice_payments_workspace_paid_idx
  on public.invoice_payments(workspace_id, paid_at desc, created_at desc);

drop trigger if exists invoice_payments_touch on public.invoice_payments;
create trigger invoice_payments_touch
  before update on public.invoice_payments
  for each row execute function public.touch_updated_at();

create or replace function public.recalculate_invoice_payment_totals(p_invoice_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_total_paid numeric(18,2);
  v_total_amount numeric(18,2);
  v_current_status text;
  v_due_date date;
  v_next_status text;
begin
  select total_amount, status, due_date
  into v_total_amount, v_current_status, v_due_date
  from public.invoices
  where id = p_invoice_id
  for update;

  if not found then
    return;
  end if;

  select coalesce(round(sum(amount), 2), 0)
  into v_total_paid
  from public.invoice_payments
  where invoice_id = p_invoice_id;

  v_next_status := v_current_status;
  if v_current_status <> 'void' then
    if v_total_paid >= v_total_amount and v_total_amount > 0 then
      v_next_status := 'paid';
    elsif v_total_paid > 0 then
      v_next_status := 'partial';
    elsif v_current_status in ('paid', 'partial') then
      v_next_status := 'sent';
    end if;
  end if;

  update public.invoices
  set total_paid = v_total_paid,
      status = v_next_status
  where id = p_invoice_id;
end;
$$;

revoke all on function public.recalculate_invoice_payment_totals(uuid) from public, anon, authenticated;
grant execute on function public.recalculate_invoice_payment_totals(uuid) to service_role;

create or replace function public.assign_payment_code_on_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.payment_code is null or trim(new.payment_code) = '' then
    new.payment_code := public.next_payment_code(new.workspace_id);
  end if;
  return new;
end;
$$;

drop trigger if exists invoice_payments_assign_code on public.invoice_payments;
create trigger invoice_payments_assign_code
  before insert on public.invoice_payments
  for each row execute function public.assign_payment_code_on_insert();

create or replace function public.record_client_invoice_payment(
  p_invoice_id uuid,
  p_user_id uuid,
  p_amount numeric,
  p_method text,
  p_reference text default null,
  p_notes text default null,
  p_purpose text default null
)
returns table(payment_id uuid, payment_code text, total_paid numeric, new_status text)
language plpgsql security definer set search_path = '' as $$
declare
  v_inv record;
  v_code text;
  v_pay_id uuid;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Payment amount must be greater than zero.';
  end if;

  select id, workspace_id, total_amount, coalesce(total_paid, 0) as total_paid, status
  into v_inv
  from public.invoices
  where id = p_invoice_id and archived_at is null
  for update;

  if not found then raise exception 'Invoice not found.'; end if;
  if v_inv.status = 'void' then raise exception 'Void invoices cannot receive payments.'; end if;
  if round(v_inv.total_paid + p_amount, 2) > round(v_inv.total_amount, 2) then
    raise exception 'Payment exceeds remaining invoice balance.';
  end if;

  v_code := public.next_payment_code(v_inv.workspace_id);

  insert into public.invoice_payments(
    invoice_id, workspace_id, payment_code, amount, paid_at, method,
    reference, notes, purpose, recorded_by, updated_by
  ) values (
    v_inv.id, v_inv.workspace_id, v_code, round(p_amount, 2), now(),
    coalesce(nullif(p_method, ''), 'bank_transfer'),
    nullif(p_reference, ''),
    nullif(p_notes, ''),
    coalesce(nullif(p_purpose, ''), 'Client Portal Payment'),
    p_user_id, p_user_id
  ) returning id into v_pay_id;

  perform public.recalculate_invoice_payment_totals(v_inv.id);

  return query
  select v_pay_id, v_code, i.total_paid, i.status
  from public.invoices i
  where i.id = v_inv.id;
end;
$$;

revoke all on function public.record_client_invoice_payment(uuid,uuid,numeric,text,text,text,text) from public, anon, authenticated;
grant execute on function public.record_client_invoice_payment(uuid,uuid,numeric,text,text,text,text) to service_role;

create or replace function public.record_workspace_invoice_payment(
  p_workspace_id uuid,
  p_invoice_id uuid,
  p_user_id uuid,
  p_amount numeric,
  p_paid_at timestamptz,
  p_method text,
  p_reference text default null,
  p_notes text default null,
  p_purpose text default null,
  p_boq_reference text default null,
  p_receipt_path text default null,
  p_receipt_name text default null,
  p_receipt_mime text default null,
  p_receipt_size bigint default null
)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_inv record;
  v_pay_id uuid;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Payment amount must be greater than zero.';
  end if;

  select id, workspace_id, milestone, total_amount, coalesce(total_paid, 0) as total_paid, status
  into v_inv
  from public.invoices
  where id = p_invoice_id and workspace_id = p_workspace_id and archived_at is null
  for update;

  if not found then raise exception 'Invoice not found.'; end if;
  if v_inv.status = 'void' then raise exception 'Void invoices cannot receive payments.'; end if;
  if round(v_inv.total_paid + p_amount, 2) > round(v_inv.total_amount, 2) then
    raise exception 'Payment exceeds remaining invoice balance.';
  end if;

  insert into public.invoice_payments(
    invoice_id, workspace_id, amount, paid_at, method,
    reference, notes, purpose, boq_reference,
    receipt_path, receipt_name, receipt_mime, receipt_size,
    recorded_by, updated_by
  ) values (
    v_inv.id, v_inv.workspace_id, round(p_amount, 2), coalesce(p_paid_at, now()),
    coalesce(nullif(p_method, ''), 'bank_transfer'),
    nullif(p_reference, ''),
    nullif(p_notes, ''),
    coalesce(nullif(p_purpose, ''), v_inv.milestone, 'Invoice Payment'),
    nullif(p_boq_reference, ''),
    nullif(p_receipt_path, ''),
    nullif(p_receipt_name, ''),
    nullif(p_receipt_mime, ''),
    p_receipt_size,
    p_user_id, p_user_id
  ) returning id into v_pay_id;

  perform public.recalculate_invoice_payment_totals(v_inv.id);
  return v_pay_id;
end;
$$;

revoke all on function public.record_workspace_invoice_payment(uuid,uuid,uuid,numeric,timestamptz,text,text,text,text,text,text,text,text,bigint) from public, anon, authenticated;
grant execute on function public.record_workspace_invoice_payment(uuid,uuid,uuid,numeric,timestamptz,text,text,text,text,text,text,text,text,bigint) to service_role;

create or replace function public.update_workspace_invoice_payment(
  p_workspace_id uuid,
  p_payment_id uuid,
  p_user_id uuid,
  p_patch jsonb
)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_pay record;
  v_inv record;
  v_other_paid numeric(18,2);
  v_next_amount numeric(18,2);
begin
  select * into v_pay from public.invoice_payments where id = p_payment_id and workspace_id = p_workspace_id for update;
  if not found then raise exception 'Payment not found.'; end if;

  select id, total_amount, status into v_inv from public.invoices where id = v_pay.invoice_id and workspace_id = p_workspace_id and archived_at is null for update;
  if not found then raise exception 'Parent invoice not found.'; end if;
  if v_inv.status = 'void' then raise exception 'Cannot modify a payment on a void invoice.'; end if;

  v_next_amount := coalesce((p_patch ->> 'amount')::numeric, v_pay.amount);
  if v_next_amount <= 0 then raise exception 'Payment amount must be greater than zero.'; end if;

  select coalesce(round(sum(amount), 2), 0) into v_other_paid
  from public.invoice_payments where invoice_id = v_pay.invoice_id and id <> v_pay.id;

  if round(v_other_paid + v_next_amount, 2) > round(v_inv.total_amount, 2) then
    raise exception 'Updated payment exceeds the invoice total.';
  end if;

  update public.invoice_payments set
    amount = round(v_next_amount, 2),
    paid_at = coalesce(nullif(p_patch ->> 'paidAt', '')::timestamptz, paid_at),
    method = coalesce(nullif(p_patch ->> 'method', ''), method),
    reference = case when p_patch ? 'reference' then nullif(p_patch ->> 'reference', '') else reference end,
    notes = case when p_patch ? 'notes' then nullif(p_patch ->> 'notes', '') else notes end,
    purpose = case when p_patch ? 'purpose' then nullif(p_patch ->> 'purpose', '') else purpose end,
    boq_reference = case when p_patch ? 'boqReference' then nullif(p_patch ->> 'boqReference', '') else boq_reference end,
    receipt_path = case when coalesce((p_patch ->> 'clearReceipt')::boolean, false) then null else receipt_path end,
    receipt_name = case when coalesce((p_patch ->> 'clearReceipt')::boolean, false) then null else receipt_name end,
    receipt_mime = case when coalesce((p_patch ->> 'clearReceipt')::boolean, false) then null else receipt_mime end,
    receipt_size = case when coalesce((p_patch ->> 'clearReceipt')::boolean, false) then null else receipt_size end,
    updated_by = p_user_id
  where id = v_pay.id;

  perform public.recalculate_invoice_payment_totals(v_pay.invoice_id);
  return v_pay.id;
end;
$$;

revoke all on function public.update_workspace_invoice_payment(uuid,uuid,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.update_workspace_invoice_payment(uuid,uuid,uuid,jsonb) to service_role;

-- Backfill missing payment_code for existing payments deterministically
do $$
declare r record;
begin
  for r in
    select id, workspace_id from public.invoice_payments where payment_code is null order by created_at, id
  loop
    update public.invoice_payments set payment_code = public.next_payment_code(r.workspace_id) where id = r.id;
  end loop;
end $$;

-- ============================================================================
-- 4. Expenses Module Table, Counters, Storage & RLS
-- ============================================================================
create table if not exists public.workspace_expense_counters (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  last_seq integer not null default 0
);

create or replace function public.next_expense_code(p_workspace_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_next integer;
begin
  insert into public.workspace_expense_counters(workspace_id, last_seq)
  values (p_workspace_id, 1)
  on conflict (workspace_id)
  do update set last_seq = public.workspace_expense_counters.last_seq + 1
  returning last_seq into v_next;

  return 'EXP-' || lpad(v_next::text, 4, '0');
end;
$$;

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  expense_code text not null,
  expense_type text not null check (char_length(trim(expense_type)) > 0),
  expense_date date not null,
  base_amount numeric(18,2) not null check (base_amount > 0),
  tax_applicable boolean not null default false,
  tax_rate numeric(7,4) check (tax_rate is null or (tax_rate >= 0 and tax_rate <= 100)),
  tax_amount numeric(18,2) not null default 0 check (tax_amount >= 0),
  total_amount numeric(18,2) not null check (total_amount > 0),
  category text not null check (char_length(trim(category)) > 0),
  project_id uuid references public.projects(id) on delete set null,
  project_name text,
  project_type text,
  payment_method text not null check (char_length(trim(payment_method)) > 0),
  reference text,
  receipt_path text,
  receipt_name text,
  receipt_mime text,
  receipt_size bigint,
  created_by uuid references auth.users(id),
  created_by_name text,
  updated_by uuid references auth.users(id),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(workspace_id, expense_code)
);

create index if not exists expenses_workspace_date_idx
  on public.expenses(workspace_id, expense_date desc, created_at desc)
  where archived_at is null;

create index if not exists expenses_project_idx
  on public.expenses(workspace_id, project_id)
  where archived_at is null;

drop trigger if exists expenses_touch on public.expenses;
create trigger expenses_touch
  before update on public.expenses
  for each row execute function public.touch_updated_at();

alter table public.expenses enable row level security;

drop policy if exists expenses_select on public.expenses;
create policy expenses_select on public.expenses
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists expenses_insert on public.expenses;
create policy expenses_insert on public.expenses
  for insert to authenticated
  with check (public.current_workspace_role(workspace_id) in ('owner','admin','member'));

drop policy if exists expenses_update on public.expenses;
create policy expenses_update on public.expenses
  for update to authenticated
  using (public.current_workspace_role(workspace_id) in ('owner','admin','member'))
  with check (public.current_workspace_role(workspace_id) in ('owner','admin','member'));

drop policy if exists expenses_delete on public.expenses;
create policy expenses_delete on public.expenses
  for delete to authenticated
  using (public.current_workspace_role(workspace_id) in ('owner','admin'));

grant select, insert, update, delete on public.expenses to authenticated;

insert into storage.buckets (id, name, public)
values
  ('expense-receipts', 'expense-receipts', false),
  ('payment-receipts', 'payment-receipts', false)
on conflict (id) do nothing;

-- ============================================================================
-- 5. Vendor Marketplace Database Catalog & Private Contact Storage
-- ============================================================================
create table if not exists public.marketplace_vendors (
  id text primary key,
  name text not null,
  initials text not null,
  description text not null default '',
  categories text[] not null default '{}',
  materials text[] not null default '{}',
  brands text[] not null default '{}',
  business_types text[] not null default '{}',
  years integer not null default 1,
  rating numeric(3,2),
  review_count integer not null default 0,
  area text not null default '',
  city text not null default '',
  state text not null default '',
  pincode text not null default '',
  lat double precision,
  lng double precision,
  status text not null default 'verified' check (status in ('draft','submitted','under_review','verified','certified','rejected','suspended','archived')),
  verified_on date,
  certification jsonb,
  hours jsonb not null default '{"open":"09:30","close":"19:00","days":"Mon–Sat"}'::jsonb,
  has_catalogue boolean not null default false,
  has_portfolio boolean not null default false,
  delivery jsonb not null default '{"local":true,"outstation":false}'::jsonb,
  installation boolean not null default false,
  service_areas text[] not null default '{}',
  installation_areas text[] not null default '{}',
  min_order text,
  languages text[] not null default '{}',
  portfolio jsonb not null default '[]'::jsonb,
  reviews jsonb not null default '[]'::jsonb,
  updated_on date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists marketplace_vendors_status_city_idx
  on public.marketplace_vendors(status, city);

alter table public.marketplace_vendors enable row level security;

drop policy if exists marketplace_vendors_select on public.marketplace_vendors;
create policy marketplace_vendors_select on public.marketplace_vendors
  for select to authenticated
  using (status in ('verified','certified'));

grant select on public.marketplace_vendors to authenticated;
grant all on public.marketplace_vendors to service_role;

-- Contact details stored strictly in a separate service-role-only table (PRD §09)
create table if not exists public.marketplace_vendor_contacts (
  vendor_id text primary key references public.marketplace_vendors(id) on delete cascade,
  phone text not null,
  email text not null,
  address text not null,
  updated_at timestamptz not null default now()
);

alter table public.marketplace_vendor_contacts enable row level security;
revoke all on public.marketplace_vendor_contacts from public, anon, authenticated;
grant all on public.marketplace_vendor_contacts to service_role;

-- Seed initial curated marketplace vendors idempotently
insert into public.marketplace_vendors (
  id, name, initials, description, categories, materials, brands, business_types,
  years, rating, review_count, area, city, state, pincode, lat, lng,
  status, verified_on, certification, hours, has_catalogue, has_portfolio,
  delivery, installation, service_areas, installation_areas, min_order, languages,
  portfolio, reviews, updated_on
) values
  ('studio-surface','Studio Surface','SS','Premium stone surface supplier specialising in marble, granite and engineered quartz for residential and commercial interior projects. Custom cutting and project supply.',array['flooring'],array['Italian Marble','Quartz','Granite','Natural Stone'],array['Caesarstone','Stone Italiana'],array['manufacturer'],8,4.8,42,'Banjara Hills','Hyderabad','Telangana','500034',17.4126,78.4392,'certified','2025-09-12','{"approvedOn":"2025-10-20","reviewDue":"2027-10-20"}'::jsonb,'{"open":"09:30","close":"19:30","days":"Mon–Sat"}'::jsonb,true,true,'{"local":true,"outstation":true}'::jsonb,true,array['Hyderabad','Bengaluru','Vijayawada'],array['Hyderabad'],'200 sq. ft.',array['English','Hindi','Telugu'],'[{"title":"Jubilee Hills villa","caption":"Statuario flooring, 4,200 sq. ft."},{"title":"Showroom — Road No. 12","caption":"Quartz and marble display gallery"},{"title":"Gachibowli office lobby","caption":"Book-matched marble feature wall"}]'::jsonb,'[{"author":"Ritika S.","company":"Atelier Nine","rating":5,"date":"2026-10-02","text":"Consistent slab quality and they kept to the cutting schedule on a tight handover.","verifiedInteraction":true},{"author":"Manoj K.","company":"Linea Interiors","rating":4.5,"date":"2026-08-19","text":"Good range of engineered quartz. Bulk pricing took a few days to confirm.","verifiedInteraction":true}]'::jsonb,'2026-11-26'),
  ('charminar-tiles','Charminar Tiles & Stone','CT','Large-format tile and stone gallery with a trade desk for interior designers and contractors.',array['flooring'],array['Tiles','Italian Marble','Granite','Wooden Flooring'],array['Kajaria','Somany','Simpolo'],array['retailer','wholesaler'],21,4.6,88,'Abids','Hyderabad','Telangana','500001',17.3924,78.4747,'certified','2025-10-01','{"approvedOn":"2025-10-18","reviewDue":"2027-04-18"}'::jsonb,'{"open":"10:00","close":"20:30","days":"Mon–Sun"}'::jsonb,true,true,'{"local":true,"outstation":false}'::jsonb,true,array['Hyderabad'],array['Hyderabad'],null,array['English','Hindi','Telugu','Urdu'],'[{"title":"Trade desk gallery","caption":"1,200+ tile SKUs on display"},{"title":"Kondapur apartments","caption":"Vitrified tiles across 64 units"}]'::jsonb,'[{"author":"Sana M.","company":"Habitat Studio","rating":4.5,"date":"2026-11-01","text":"Huge range and helpful trade desk. Delivery slots fill up quickly.","verifiedInteraction":true}]'::jsonb,'2026-11-26'),
  ('deccan-timber','Deccan Timber & Boards','DT','Distributor of plywood, MDF, veneers and laminates with same-day dispatch across Hyderabad.',array['wood'],array['Plywood','MDF','HDF','Veneer','Laminates'],array['Greenply','Century','Merino'],array['distributor'],15,4.7,67,'Kukatpally','Hyderabad','Telangana','500072',17.4948,78.3996,'certified','2025-07-05','{"approvedOn":"2025-08-01","reviewDue":"2027-08-01"}'::jsonb,'{"open":"09:00","close":"19:00","days":"Mon–Sat"}'::jsonb,true,false,'{"local":true,"outstation":true}'::jsonb,false,array['Hyderabad','Warangal'],'{}','20 sheets',array['English','Hindi'],'[]'::jsonb,'[]'::jsonb,'2026-11-26'),
  ('lumina-lighting','Lumina Lighting','LL','Decorative and architectural lighting studio with an in-house design desk for residential projects.',array['lighting'],array['Decorative Lighting','Architectural Lighting'],array['Philips Hue','Jaquar Lighting'],array['retailer','dealer'],6,4.4,23,'Jubilee Hills','Hyderabad','Telangana','500033',17.4318,78.4071,'verified','2026-02-14',null,'{"open":"11:00","close":"21:00","days":"Tue–Sun"}'::jsonb,true,true,'{"local":true,"outstation":false}'::jsonb,true,array['Hyderabad'],array['Hyderabad'],null,array['English','Hindi'],'[{"title":"Penthouse living room","caption":"Layered decorative lighting plan"}]'::jsonb,'[]'::jsonb,'2026-11-26'),
  ('hitech-modular','HiTech Modular Kitchens','HM','Modular kitchen and wardrobe manufacturer with soft-close hardware and on-site installation teams.',array['furniture','kitchen'],array['Modular Furniture','Modular Kitchen Hardware','Hinges','Channels'],array['Hettich','Hafele','Blum'],array['manufacturer','contractor'],11,4.3,31,'Madhapur','Hyderabad','Telangana','500081',17.4483,78.3915,'verified','2025-12-03',null,'{"open":"10:00","close":"19:00","days":"Mon–Sat"}'::jsonb,true,true,'{"local":true,"outstation":true}'::jsonb,true,array['Hyderabad','Bengaluru'],array['Hyderabad','Bengaluru'],'1 kitchen',array['English','Hindi'],'[{"title":"Lakeview Villa kitchen","caption":"Acrylic shutters with Blum hardware"}]'::jsonb,'[]'::jsonb,'2026-11-26'),
  ('secunderabad-sanitary','Secunderabad Sanitary House','SS','Bath fittings and sanitaryware dealer stocking premium faucet and shower systems.',array['bathroom'],array['Faucets','Basins','Sanitaryware','Shower Systems'],array['Jaquar','Kohler','Grohe'],array['dealer','retailer'],27,null,0,'Secunderabad','Hyderabad','Telangana','500003',17.4399,78.4983,'verified','2026-10-28',null,'{"open":"10:00","close":"20:00","days":"Mon–Sat"}'::jsonb,false,false,'{"local":true,"outstation":false}'::jsonb,false,array['Hyderabad'],'{}',null,array['English','Hindi'],'[]'::jsonb,'[]'::jsonb,'2026-11-26'),
  ('kondapur-stone','Kondapur Stone Depot','KS','Granite and marble yard.',array['flooring'],array['Granite','Marble'],'{}',array['wholesaler'],4,3.9,9,'Kondapur','Hyderabad','Telangana','500084',17.4622,78.3568,'suspended',null,null,'{"open":"09:00","close":"18:00","days":"Mon–Sat"}'::jsonb,false,false,'{"local":true,"outstation":false}'::jsonb,false,array['Hyderabad'],'{}',null,array['English','Hindi'],'[]'::jsonb,'[]'::jsonb,'2026-11-26'),
  ('weave-fabrics','Weave & Drape Furnishings','WD','Curtains, blinds and upholstery fabrics with a measuring and stitching service.',array['fabrics'],array['Curtains','Blinds','Upholstery Fabric','Carpets'],array['D''Decor','Sarom'],array['retailer','service_provider'],9,4.5,18,'Ameerpet','Hyderabad','Telangana','500016',17.4375,78.4482,'verified','2026-05-20',null,'{"open":"10:30","close":"20:30","days":"Mon–Sun"}'::jsonb,true,false,'{"local":true,"outstation":false}'::jsonb,true,array['Hyderabad'],array['Hyderabad'],null,array['English','Hindi'],'[]'::jsonb,'[]'::jsonb,'2026-11-26'),
  ('unlisted-wallcraft','Wallcraft Panels','WP','Wallpaper and decorative wall panels. Location pending confirmation.',array['wall'],array['Wallpaper','Wall Panels'],'{}',array['retailer'],3,4.1,6,'Begumpet','Hyderabad','Telangana','500016',null,null,'verified','2026-09-09',null,'{"open":"10:00","close":"19:00","days":"Mon–Sat"}'::jsonb,false,false,'{"local":true,"outstation":false}'::jsonb,true,array['Hyderabad'],array['Hyderabad'],null,array['English','Hindi'],'[]'::jsonb,'[]'::jsonb,'2026-11-26'),
  ('marblecraft-blr','Marblecraft Bengaluru','MB','Imported Italian marble and onyx specialists with CNC inlay work.',array['flooring'],array['Italian Marble','Marble','Natural Stone'],array['Antolini'],array['wholesaler','fabricator'],18,4.7,54,'Peenya','Bengaluru','Karnataka','560058',13.0285,77.5197,'certified','2025-06-10','{"approvedOn":"2025-07-02","reviewDue":"2027-07-02"}'::jsonb,'{"open":"09:00","close":"18:30","days":"Mon–Sat"}'::jsonb,true,true,'{"local":true,"outstation":true}'::jsonb,true,array['Bengaluru','Chennai','Hyderabad'],array['Bengaluru'],'150 sq. ft.',array['English','Hindi'],'[{"title":"Sadashivanagar residence","caption":"Onyx backlit bar counter"}]'::jsonb,'[]'::jsonb,'2026-11-26'),
  ('indiranagar-lighting','Indiranagar Lighting Co.','IL','Decorative, architectural and smart lighting with lighting-design consultations.',array['lighting'],array['Decorative Lighting','Architectural Lighting','Smart Lighting'],array['Philips Hue','Wipro'],array['retailer'],10,4.9,47,'Indiranagar','Bengaluru','Karnataka','560038',12.9784,77.6408,'certified','2025-04-11','{"approvedOn":"2025-05-15","reviewDue":"2027-05-15"}'::jsonb,'{"open":"11:00","close":"21:00","days":"Mon–Sun"}'::jsonb,true,true,'{"local":true,"outstation":true}'::jsonb,false,array['Bengaluru'],'{}','On request',array['English','Hindi'],'[]'::jsonb,'[]'::jsonb,'2026-11-26'),
  ('whitefield-woodworks','Whitefield Woodworks','WW','Custom furniture and carpentry workshop for villas and offices.',array['furniture','services'],array['Custom Furniture','Upholstery','Carpentry'],'{}',array['custom_manufacturer','contractor'],12,4.6,29,'Whitefield','Bengaluru','Karnataka','560066',12.9698,77.75,'verified','2026-01-21',null,'{"open":"09:00","close":"19:00","days":"Mon–Sat"}'::jsonb,false,true,'{"local":true,"outstation":false}'::jsonb,true,array['Bengaluru'],array['Bengaluru'],null,array['English','Kannada','Hindi'],'[{"title":"Tech park cafeteria","caption":"120 custom bench seats"}]'::jsonb,'[]'::jsonb,'2026-11-26'),
  ('pune-plyhouse','Pune Ply House','PP','Plywood, laminates and edge-banding supplies for carpenters and designers.',array['wood'],array['Plywood','Laminates','Veneer'],array['Greenply','Merino'],array['distributor','retailer'],14,4.4,38,'Kondhwa','Pune','Maharashtra','411048',18.4777,73.8915,'verified','2025-11-30',null,'{"open":"09:30","close":"20:00","days":"Mon–Sat"}'::jsonb,true,false,'{"local":true,"outstation":true}'::jsonb,false,array['Pune','Mumbai'],'{}','10 sheets',array['English','Hindi'],'[]'::jsonb,'[]'::jsonb,'2026-11-26'),
  ('adyar-bath','Adyar Bath Studio','AB','Experience centre for faucets, wellness showers and sanitaryware.',array['bathroom'],array['Faucets','Shower Systems','Sanitaryware'],array['Grohe','Hansgrohe'],array['dealer'],7,4.5,21,'Adyar','Chennai','Tamil Nadu','600020',13.0012,80.2565,'certified','2025-08-08','{"approvedOn":"2025-09-01","reviewDue":"2026-09-01"}'::jsonb,'{"open":"10:00","close":"20:00","days":"Mon–Sat"}'::jsonb,true,true,'{"local":true,"outstation":false}'::jsonb,true,array['Chennai'],array['Chennai'],null,array['English','Tamil'],'[]'::jsonb,'[]'::jsonb,'2026-11-26'),
  ('andheri-glass','Andheri Glass & Aluminium','AG','Toughened glass partitions, shower enclosures and aluminium profiles.',array['glass'],array['Toughened Glass','Aluminium','Stainless Steel'],'{}',array['fabricator','service_provider'],16,4.2,26,'Andheri East','Mumbai','Maharashtra','400069',19.1136,72.8697,'verified','2026-03-17',null,'{"open":"09:00","close":"18:00","days":"Mon–Sat"}'::jsonb,false,true,'{"local":true,"outstation":true}'::jsonb,true,array['Mumbai'],array['Mumbai'],null,array['English','Hindi','Marathi'],'[{"title":"BKC office floor","caption":"Frameless glass cabins"}]'::jsonb,'[]'::jsonb,'2026-11-26')
on conflict (id) do nothing;

insert into public.marketplace_vendor_contacts (vendor_id, phone, email, address) values
  ('studio-surface','+91 98765 43210','sales@studiosurface.in','Road No. 12, Banjara Hills, Hyderabad 500034'),
  ('charminar-tiles','+91 98575 14820','sales@charminartiles.in','Abids, Hyderabad 500001'),
  ('deccan-timber','+91 90004 22118','orders@deccantimber.in','KPHB Phase 3, Kukatpally, Hyderabad 500072'),
  ('lumina-lighting','+91 96661 30245','studio@luminalighting.in','Road No. 36, Jubilee Hills, Hyderabad 500033'),
  ('hitech-modular','+91 98480 77231','projects@hitechmodular.in','Ayyappa Society, Madhapur, Hyderabad 500081'),
  ('secunderabad-sanitary','+91 94400 51893','trade@ssh.in','SD Road, Secunderabad 500003'),
  ('weave-fabrics','+91 97010 66420','hello@weavedrape.in','Ameerpet X Roads, Hyderabad 500016'),
  ('unlisted-wallcraft','+91 91234 70045','info@wallcraft.in','Begumpet, Hyderabad 500016'),
  ('marblecraft-blr','+91 98450 31277','sales@marblecraft.in','Peenya Industrial Area, Bengaluru 560058'),
  ('indiranagar-lighting','+91 99001 45672','design@indiranagarlighting.in','100 Feet Road, Indiranagar, Bengaluru 560038'),
  ('whitefield-woodworks','+91 97411 20983','workshop@whitefieldwood.in','ITPL Main Road, Whitefield, Bengaluru 560066'),
  ('pune-plyhouse','+91 98220 64410','orders@puneply.in','NIBM Road, Kondhwa, Pune 411048'),
  ('adyar-bath','+91 98410 88213','experience@adyarbath.in','LB Road, Adyar, Chennai 600020'),
  ('andheri-glass','+91 98203 55102','quotes@andheriglass.in','MIDC, Andheri East, Mumbai 400069')
on conflict (vendor_id) do nothing;

-- ============================================================================
-- 6. Platform Admin & Marketing Submissions Tables
-- ============================================================================
create table if not exists public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'contact' check (kind in ('contact','demo')),
  name text not null,
  email text not null,
  phone text,
  company text,
  business_type text,
  team_size text,
  preferred_time text,
  subject text,
  message text,
  status text not null default 'new' check (status in ('new','reviewed','replied','archived')),
  created_at timestamptz not null default now()
);

alter table public.contact_submissions enable row level security;
revoke all on public.contact_submissions from public, anon, authenticated;
grant all on public.contact_submissions to service_role;

create table if not exists public.cms_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  section text not null default 'marketing',
  content jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.cms_pages enable row level security;
revoke all on public.cms_pages from public, anon, authenticated;
grant all on public.cms_pages to service_role;

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  summary text,
  content text not null default '',
  category text,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  published_at timestamptz,
  author_id uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.blog_posts enable row level security;
revoke all on public.blog_posts from public, anon, authenticated;
grant all on public.blog_posts to service_role;

create table if not exists public.promotional_offers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  discount_type text not null default 'percentage' check (discount_type in ('percentage','fixed')),
  discount_value numeric(12,2) not null default 0 check (discount_value >= 0),
  valid_from timestamptz,
  valid_until timestamptz,
  status text not null default 'active' check (status in ('draft','active','paused','expired')),
  usage_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.promotional_offers enable row level security;
revoke all on public.promotional_offers from public, anon, authenticated;
grant all on public.promotional_offers to service_role;

drop trigger if exists cms_pages_touch on public.cms_pages;
create trigger cms_pages_touch before update on public.cms_pages for each row execute function public.touch_updated_at();

drop trigger if exists blog_posts_touch on public.blog_posts;
create trigger blog_posts_touch before update on public.blog_posts for each row execute function public.touch_updated_at();

drop trigger if exists promotional_offers_touch on public.promotional_offers;
create trigger promotional_offers_touch before update on public.promotional_offers for each row execute function public.touch_updated_at();
