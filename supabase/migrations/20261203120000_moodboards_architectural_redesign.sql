-- Upgrade Mood Boards for Architectural Presentation Builder & Pixel-Accurate PDF Export
-- Forward-only, additive, backward-compatible migration preserving all existing mood_boards rows.

alter table public.mood_boards
  add column if not exists project_name text,
  add column if not exists client_name text,
  add column if not exists client_subtitle text,
  add column if not exists boq_reference text,
  add column if not exists selected_template text default 'grid-4x4',
  add column if not exists subtitle text,
  add column if not exists project_location text,
  add column if not exists project_type text,
  add column if not exists creation_date date,
  add column if not exists reference_number text,
  add column if not exists prepared_by text,
  add column if not exists version_number text default 'v1.0',
  add column if not exists additional_notes text,
  add column if not exists theme text not null default 'editorial',
  add column if not exists presentation_data jsonb;

alter table public.mood_boards drop constraint if exists mood_boards_theme_check;
alter table public.mood_boards
  add constraint mood_boards_theme_check
  check (theme in ('editorial', 'light', 'dark'));

create table if not exists public.mood_board_assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  mood_board_id uuid references public.mood_boards(id) on delete cascade,
  section_role text not null default 'general',
  storage_path text not null,
  original_filename text,
  mime_type text,
  size_bytes bigint,
  caption text,
  label text,
  display_order integer not null default 0,
  crop_settings jsonb not null default '{"x":50,"y":50,"zoom":1}'::jsonb,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists mood_board_assets_workspace_board_idx
  on public.mood_board_assets(workspace_id, mood_board_id, display_order);

alter table public.mood_board_assets enable row level security;

drop policy if exists mood_board_assets_select_member on public.mood_board_assets;
create policy mood_board_assets_select_member on public.mood_board_assets
  for select to authenticated using (public.is_workspace_member(workspace_id));

drop policy if exists mood_board_assets_insert_writer on public.mood_board_assets;
create policy mood_board_assets_insert_writer on public.mood_board_assets
  for insert to authenticated
  with check (
    public.current_workspace_role(workspace_id) in ('owner','admin','member')
    and created_by = (select auth.uid())
  );

drop policy if exists mood_board_assets_update_writer on public.mood_board_assets;
create policy mood_board_assets_update_writer on public.mood_board_assets
  for update to authenticated
  using (public.current_workspace_role(workspace_id) in ('owner','admin','member'));

drop policy if exists mood_board_assets_delete_writer on public.mood_board_assets;
create policy mood_board_assets_delete_writer on public.mood_board_assets
  for delete to authenticated
  using (public.current_workspace_role(workspace_id) in ('owner','admin','member'));

grant select, insert, update, delete on public.mood_board_assets to authenticated;
grant select, insert, update, delete on public.mood_boards to authenticated;

drop trigger if exists mood_board_assets_touch on public.mood_board_assets;
create trigger mood_board_assets_touch
  before update on public.mood_board_assets
  for each row execute function public.touch_updated_at();
