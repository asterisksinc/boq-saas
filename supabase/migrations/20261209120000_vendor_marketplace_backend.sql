create table if not exists public.vendor_saved (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  vendor_id text not null,
  saved_by uuid not null references auth.users(id),
  saved_at timestamptz not null default now(),
  primary key (workspace_id, vendor_id)
);

create table if not exists public.vendor_recent_views (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  vendor_id text not null,
  viewed_by uuid not null references auth.users(id),
  viewed_at timestamptz not null default now(),
  primary key (workspace_id, vendor_id)
);

create table if not exists public.vendor_notes (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  vendor_id text not null,
  note text not null default '',
  updated_by uuid not null references auth.users(id),
  updated_at timestamptz not null default now(),
  primary key (workspace_id, vendor_id)
);

create table if not exists public.vendor_sourcing_lists (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  project_id uuid null,
  project_name text null,
  location text not null default '',
  categories jsonb not null default '[]'::jsonb,
  notes text not null default '',
  shared boolean not null default false,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vendor_sourcing_list_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  list_id uuid not null references public.vendor_sourcing_lists(id) on delete cascade,
  vendor_id text not null,
  category text not null default 'services',
  shortlisted boolean not null default false,
  added_by uuid not null references auth.users(id),
  added_at timestamptz not null default now(),
  unique (workspace_id, list_id, vendor_id)
);

create table if not exists public.vendor_contact_challenges (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  vendor_id text not null,
  requested_by uuid not null references auth.users(id),
  method text not null check (method in ('email','sms')),
  code_hash text not null,
  attempts_left integer not null default 5,
  expires_at timestamptz not null,
  resend_at timestamptz not null,
  used_at timestamptz null,
  created_at timestamptz not null default now()
);

create table if not exists public.vendor_contact_disclosures (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  vendor_id text not null,
  requested_by uuid not null references auth.users(id),
  method text not null check (method in ('email','sms')),
  status text not null default 'pending' check (status in ('pending','success','failed')),
  created_at timestamptz not null default now(),
  verified_at timestamptz null
);

create index if not exists vendor_contact_disclosures_workspace_created_idx on public.vendor_contact_disclosures(workspace_id, created_at desc);
create index if not exists vendor_sourcing_lists_workspace_updated_idx on public.vendor_sourcing_lists(workspace_id, updated_at desc);

alter table public.vendor_saved enable row level security;
alter table public.vendor_recent_views enable row level security;
alter table public.vendor_notes enable row level security;
alter table public.vendor_sourcing_lists enable row level security;
alter table public.vendor_sourcing_list_items enable row level security;
alter table public.vendor_contact_challenges enable row level security;
alter table public.vendor_contact_disclosures enable row level security;

-- The API uses the existing get_current_context() authorization boundary. These policies prevent direct cross-tenant access.
create policy vendor_saved_workspace_policy on public.vendor_saved using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy vendor_recent_views_workspace_policy on public.vendor_recent_views using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy vendor_notes_workspace_policy on public.vendor_notes using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy vendor_sourcing_lists_workspace_policy on public.vendor_sourcing_lists using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy vendor_sourcing_items_workspace_policy on public.vendor_sourcing_list_items using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy vendor_contact_challenges_workspace_policy on public.vendor_contact_challenges using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy vendor_contact_disclosures_workspace_policy on public.vendor_contact_disclosures using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
