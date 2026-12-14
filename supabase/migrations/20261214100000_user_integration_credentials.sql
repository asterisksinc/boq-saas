-- Per-user provider credentials. Secrets are encrypted by the application before storage.
create table if not exists public.user_integration_credentials (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  encrypted_config text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create index if not exists idx_user_integration_credentials_user
  on public.user_integration_credentials(user_id, workspace_id);

alter table public.user_integration_credentials enable row level security;

drop policy if exists "Users can manage their own integration credentials" on public.user_integration_credentials;
create policy "Users can manage their own integration credentials"
  on public.user_integration_credentials for all
  using (user_id = auth.uid() and public.is_workspace_member(workspace_id))
  with check (user_id = auth.uid() and public.is_workspace_member(workspace_id));

grant select, insert, update, delete on public.user_integration_credentials to authenticated;

drop trigger if exists touch_user_integration_credentials_updated_at on public.user_integration_credentials;
create trigger touch_user_integration_credentials_updated_at
  before update on public.user_integration_credentials
  for each row execute procedure public.touch_updated_at();
