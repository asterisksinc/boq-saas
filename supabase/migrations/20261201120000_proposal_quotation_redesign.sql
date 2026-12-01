-- Upgrade Proposals / Quotations for Reference Quotation Redesign
-- Forward-only, additive, backward-compatible migration preserving all existing proposals.

alter table public.proposals
  add column if not exists proposal_title text,
  add column if not exists quotation_number text,
  add column if not exists quotation_date date,
  add column if not exists valid_till date,
  add column if not exists price_version text,
  add column if not exists prepared_by text,
  add column if not exists revision_number text not null default 'R0',
  add column if not exists parent_proposal_id uuid references public.proposals(id) on delete set null,
  add column if not exists client_contact text,
  add column if not exists client_email text,
  add column if not exists property_name text,
  add column if not exists configuration text,
  add column if not exists site_location text,
  add column if not exists subtotal numeric(18,2),
  add column if not exists discount_amount numeric(18,2),
  add column if not exists tax_percent numeric(7,4),
  add column if not exists tax_amount numeric(18,2),
  add column if not exists quotation_data jsonb;

alter table public.proposals drop constraint if exists proposals_status_check;
alter table public.proposals
  add constraint proposals_status_check
  check (status in ('draft','sent','viewed','approved','accepted','revisions','won','rejected','lost','expired'));

create index if not exists proposals_workspace_quotation_number_idx
  on public.proposals(workspace_id, quotation_number)
  where archived_at is null and quotation_number is not null;

create index if not exists proposals_workspace_project_idx
  on public.proposals(workspace_id, project_id)
  where archived_at is null and project_id is not null;

grant update (
  project_id,
  project_name,
  client_name,
  proposed_value,
  expiry_date,
  internal_notes,
  scope_items,
  status,
  sent_at,
  archived_at,
  updated_by,
  proposal_title,
  quotation_number,
  quotation_date,
  valid_till,
  price_version,
  prepared_by,
  revision_number,
  parent_proposal_id,
  client_contact,
  client_email,
  property_name,
  configuration,
  site_location,
  subtotal,
  discount_amount,
  tax_percent,
  tax_amount,
  quotation_data
) on public.proposals to authenticated;
