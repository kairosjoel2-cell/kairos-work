-- ═══════════════════════════════════════════════════════════════════════════
-- KAIROS Workspace — initial schema
-- Run in Supabase Dashboard → SQL Editor (or `supabase db push`).
-- Enables Row Level Security on every table. Service-role writes are used
-- only inside SECURITY DEFINER helpers and trusted server routes.
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";

-- ── Enums ────────────────────────────────────────────────────────────────────
do $$ begin
  create type project_status as enum ('planning', 'active', 'on_hold', 'completed', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type task_priority as enum ('low', 'medium', 'high', 'urgent');
exception when duplicate_object then null; end $$;

do $$ begin
  create type task_status as enum ('todo', 'in_progress', 'review', 'done');
exception when duplicate_object then null; end $$;

do $$ begin
  create type member_role as enum ('owner', 'admin', 'member', 'viewer');
exception when duplicate_object then null; end $$;

do $$ begin
  create type invite_status as enum ('pending', 'accepted', 'revoked');
exception when duplicate_object then null; end $$;

-- ── Tables ───────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  role text not null default 'member' check (role in ('member','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  description text check (char_length(description) <= 500),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role member_role not null default 'member',
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null,
  role member_role not null default 'member' check (role in ('admin','member','viewer')),
  token text not null default encode(gen_random_bytes(24), 'hex'),
  status invite_status not null default 'pending',
  invited_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (workspace_id, email)
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text check (char_length(description) <= 2000),
  status project_status not null default 'planning',
  deadline date,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text check (char_length(description) <= 4000),
  priority task_priority not null default 'medium',
  status task_status not null default 'todo',
  due_date date,
  assignee_id uuid references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete cascade,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ── Indexes ──────────────────────────────────────────────────────────────────
create index if not exists idx_ws_members_user on public.workspace_members(user_id);
create index if not exists idx_ws_members_ws on public.workspace_members(workspace_id);
create index if not exists idx_projects_ws on public.projects(workspace_id);
create index if not exists idx_tasks_project on public.tasks(project_id);
create index if not exists idx_tasks_assignee on public.tasks(assignee_id);
create index if not exists idx_tasks_status on public.tasks(status);
create index if not exists idx_activities_ws_time on public.activities(workspace_id, created_at desc);
create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);
create index if not exists idx_invites_token on public.invites(token);

-- ── Helper: current user's workspace membership role ────────────────────────
create or replace function public.my_workspace_role(ws uuid)
returns member_role
language sql stable security definer set search_path = ''
as $fn$
  select wm.role
  from public.workspace_members wm
  where wm.workspace_id = ws and wm.user_id = auth.uid();
$fn$;

create or replace function public.is_platform_admin()
returns boolean
language sql stable security definer set search_path = ''
as $fn$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$fn$;

-- Checks membership for an arbitrary user without triggering recursive RLS.
create or replace function public.is_workspace_user(ws uuid, member uuid)
returns boolean
language sql stable security definer set search_path = ''
as $fn$
  select public.my_workspace_role(ws) is not null
    and exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = ws and wm.user_id = member
    );
$fn$;

-- ── Triggers ─────────────────────────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $fn$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$fn$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep tasks.completed_at consistent with status transitions.
create or replace function public.touch_task_completion()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'done' and old.status is distinct from 'done' then
    new.completed_at := now();
  elsif new.status <> 'done' then
    new.completed_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_touch_task_completion on public.tasks;
create trigger trg_touch_task_completion
  before update on public.tasks
  for each row execute function public.touch_task_completion();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_touch_projects_updated on public.projects;
create trigger trg_touch_projects_updated before update on public.projects
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_touch_tasks_updated on public.tasks;
create trigger trg_touch_tasks_updated before update on public.tasks
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_touch_workspaces_updated on public.workspaces;
create trigger trg_touch_workspaces_updated before update on public.workspaces
  for each row execute function public.touch_updated_at();

-- Project progress = share of tasks in done status (computed on read).
create or replace function public.project_progress(p uuid)
returns numeric
language sql stable
as $$
  select coalesce(
    round(100.0 * count(*) filter (where t.status = 'done') / greatest(count(*), 1)),
    0)
  from public.tasks t
  where t.project_id = p;
$$;

-- ── Row Level Security ───────────────────────────────────────────────────────
alter table public.profiles          enable row level security;
alter table public.workspaces        enable row level security;
alter table public.workspace_members enable row level security;
alter table public.invites           enable row level security;
alter table public.projects          enable row level security;
alter table public.tasks             enable row level security;
alter table public.activities        enable row level security;
alter table public.notifications     enable row level security;

-- profiles: self read/update; admins read all.
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select
  using (id = auth.uid() or public.is_platform_admin());

drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- workspaces: owner + members read; owner updates; platform admins full.
drop policy if exists "workspaces_select" on public.workspaces;
create policy "workspaces_select" on public.workspaces for select
  to authenticated
  using (owner_id = auth.uid()
      or public.my_workspace_role(id) is not null
      or public.is_platform_admin());

drop policy if exists "workspaces_insert" on public.workspaces;
create policy "workspaces_insert" on public.workspaces for insert
  with check (owner_id = auth.uid());

drop policy if exists "workspaces_update" on public.workspaces;
create policy "workspaces_update" on public.workspaces for update
  using (owner_id = auth.uid() or public.is_platform_admin())
  with check (owner_id = auth.uid() or public.is_platform_admin());

drop policy if exists "workspaces_delete" on public.workspaces;
create policy "workspaces_delete" on public.workspaces for delete
  using (owner_id = auth.uid() or public.is_platform_admin());

-- workspace_members: use SECURITY DEFINER role helper to avoid recursive RLS.
drop policy if exists "members_select" on public.workspace_members;
create policy "members_select" on public.workspace_members for select
  to authenticated
  using (user_id = auth.uid()
      or public.my_workspace_role(workspace_id) is not null
      or public.is_platform_admin());

drop policy if exists "members_insert" on public.workspace_members;
create policy "members_insert" on public.workspace_members for insert
  to authenticated
  with check (
    role <> 'owner'
    and (
      public.my_workspace_role(workspace_id) in ('owner','admin')
      or public.is_platform_admin()
    )
  );

drop policy if exists "members_update" on public.workspace_members;
create policy "members_update" on public.workspace_members for update
  to authenticated
  using (
    public.my_workspace_role(workspace_id) = 'owner'
    or public.is_platform_admin()
  )
  with check (
    (public.my_workspace_role(workspace_id) = 'owner' or public.is_platform_admin())
    and (user_id <> auth.uid() or role = 'owner')
    and (role <> 'owner' or user_id = auth.uid())
  );

drop policy if exists "members_delete" on public.workspace_members;
create policy "members_delete" on public.workspace_members for delete
  to authenticated
  using (
    role <> 'owner'
    and (
      user_id = auth.uid()
      or public.my_workspace_role(workspace_id) in ('owner','admin')
      or public.is_platform_admin()
    )
  );

-- invites: role helper avoids membership-policy recursion.
drop policy if exists "invites_select" on public.invites;
create policy "invites_select" on public.invites for select
  to authenticated
  using (
    public.my_workspace_role(workspace_id) in ('owner','admin')
    or public.is_platform_admin()
  );

drop policy if exists "invites_insert" on public.invites;
create policy "invites_insert" on public.invites for insert
  to authenticated
  with check (
    public.my_workspace_role(workspace_id) in ('owner','admin')
    or public.is_platform_admin()
  );

drop policy if exists "invites_update" on public.invites;
create policy "invites_update" on public.invites for update
  to authenticated
  using (
    public.my_workspace_role(workspace_id) in ('owner','admin')
    or public.is_platform_admin()
  )
  with check (
    public.my_workspace_role(workspace_id) in ('owner','admin')
    or public.is_platform_admin()
  );

drop policy if exists "invites_delete" on public.invites;
create policy "invites_delete" on public.invites for delete
  to authenticated
  using (
    public.my_workspace_role(workspace_id) in ('owner','admin')
    or public.is_platform_admin()
  );

-- projects / tasks: workspace members read; member+ write; viewer read-only.
drop policy if exists "projects_select" on public.projects;
create policy "projects_select" on public.projects for select
  using (public.my_workspace_role(workspace_id) is not null or public.is_platform_admin());

drop policy if exists "projects_insert" on public.projects;
create policy "projects_insert" on public.projects for insert
  with check (public.my_workspace_role(workspace_id) in ('owner','admin','member'));

drop policy if exists "projects_update" on public.projects;
create policy "projects_update" on public.projects for update
  using (public.my_workspace_role(workspace_id) in ('owner','admin','member'))
  with check (public.my_workspace_role(workspace_id) in ('owner','admin','member'));

drop policy if exists "projects_delete" on public.projects;
create policy "projects_delete" on public.projects for delete
  using (public.my_workspace_role(workspace_id) in ('owner','admin'));

drop policy if exists "tasks_select" on public.tasks;
create policy "tasks_select" on public.tasks for select
  using (
    exists (select 1 from public.projects pr where pr.id = project_id
            and (public.my_workspace_role(pr.workspace_id) is not null))
    or public.is_platform_admin()
  );

drop policy if exists "tasks_insert" on public.tasks;
create policy "tasks_insert" on public.tasks for insert
  to authenticated
  with check (
    exists (select 1 from public.projects pr where pr.id = project_id
            and public.my_workspace_role(pr.workspace_id) in ('owner','admin','member')
            and (assignee_id is null or public.is_workspace_user(pr.workspace_id, assignee_id)))
  );

drop policy if exists "tasks_update" on public.tasks;
create policy "tasks_update" on public.tasks for update
  to authenticated
  using (
    exists (select 1 from public.projects pr where pr.id = project_id
            and public.my_workspace_role(pr.workspace_id) in ('owner','admin','member'))
  )
  with check (
    exists (select 1 from public.projects pr where pr.id = project_id
            and public.my_workspace_role(pr.workspace_id) in ('owner','admin','member')
            and (assignee_id is null or public.is_workspace_user(pr.workspace_id, assignee_id)))
  );

drop policy if exists "tasks_delete" on public.tasks;
create policy "tasks_delete" on public.tasks for delete
  using (
    exists (select 1 from public.projects pr where pr.id = project_id
            and public.my_workspace_role(pr.workspace_id) in ('owner','admin'))
  );

-- activities: members read; inserts happen via server (owner/admin/member check server-side too).
drop policy if exists "activities_select" on public.activities;
create policy "activities_select" on public.activities for select
  using (public.my_workspace_role(workspace_id) is not null or public.is_platform_admin());

drop policy if exists "activities_insert" on public.activities;
create policy "activities_insert" on public.activities for insert
  with check (actor_id = auth.uid() and public.my_workspace_role(workspace_id) is not null);

-- notifications: strictly per-user.
drop policy if exists "notifications_select" on public.notifications;
create policy "notifications_select" on public.notifications for select
  using (user_id = auth.uid());

drop policy if exists "notifications_insert" on public.notifications;
create policy "notifications_insert" on public.notifications for insert
  with check (user_id = auth.uid());

drop policy if exists "notifications_update" on public.notifications;
create policy "notifications_update" on public.notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "notifications_delete" on public.notifications;
create policy "notifications_delete" on public.notifications for delete
  using (user_id = auth.uid());


-- Explicit Data API grants: Supabase no longer assumes new public tables are exposed.
grant usage on schema public to authenticated;
grant select, update, delete on
  public.profiles, public.workspaces, public.workspace_members, public.invites,
  public.projects, public.tasks, public.activities, public.notifications
to authenticated;
grant insert on
  public.profiles, public.invites, public.projects, public.tasks, public.activities, public.notifications
to authenticated;
revoke insert on public.workspaces, public.workspace_members from authenticated;

-- Authorization helpers are callable only by signed-in users; no anonymous probing.
revoke all on function public.my_workspace_role(uuid) from public, anon;
revoke all on function public.is_platform_admin() from public, anon;
grant execute on function public.my_workspace_role(uuid) to authenticated;
grant execute on function public.is_platform_admin() to authenticated;
revoke all on function public.is_workspace_user(uuid, uuid) from public, anon;
grant execute on function public.is_workspace_user(uuid, uuid) to authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
