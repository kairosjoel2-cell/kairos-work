-- ============================================================================
-- KAIROS WORKSPACE - COMPLETE DATABASE SCHEMA
-- Run this entire file in: Supabase Dashboard -> SQL Editor -> New query
-- It is idempotent: safe to re-run.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PROFILES (extends auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  bio text,
  role text not null default 'member' check (role in ('member', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);

-- ----------------------------------------------------------------------------
-- 2. WORKSPACES (teams)
-- ----------------------------------------------------------------------------
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workspaces_owner_idx on public.workspaces (owner_id);

-- ----------------------------------------------------------------------------
-- 3. WORKSPACE MEMBERS + ROLE-BASED ACCESS
-- ----------------------------------------------------------------------------
create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member'
    check (role in ('owner', 'admin', 'member', 'viewer')),
  invited_by uuid references public.profiles(id) on delete set null,
  invited_email text,
  status text not null default 'active' check (status in ('pending', 'active')),
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create index if not exists workspace_members_workspace_idx
  on public.workspace_members (workspace_id);
create index if not exists workspace_members_user_idx
  on public.workspace_members (user_id);

-- ----------------------------------------------------------------------------
-- 4. PROJECTS
-- ----------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  description text,
  status text not null default 'planning'
    check (status in ('planning', 'active', 'review', 'completed', 'archived')),
  deadline date,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_workspace_idx on public.projects (workspace_id);
create index if not exists projects_status_idx on public.projects (status);

-- ----------------------------------------------------------------------------
-- 5. TASKS
-- ----------------------------------------------------------------------------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'todo'
    check (status in ('todo', 'in_progress', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  due_date date,
  assignee_id uuid references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete cascade,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tasks_project_idx on public.tasks (project_id);
create index if not exists tasks_assignee_idx on public.tasks (assignee_id);
create index if not exists tasks_status_idx on public.tasks (status);
create index if not exists tasks_due_date_idx on public.tasks (due_date);

-- ----------------------------------------------------------------------------
-- 6. ACTIVITIES (audit / feed)
-- ----------------------------------------------------------------------------
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  workspace_id uuid references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activities_workspace_idx on public.activities (workspace_id);
create index if not exists activities_created_idx on public.activities (created_at desc);

-- ----------------------------------------------------------------------------
-- 7. NOTIFICATIONS
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text,
  type text not null default 'info'
    check (type in ('info', 'task_assigned', 'task_completed', 'deadline', 'workspace', 'mention')),
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on public.notifications (user_id, read);

-- ----------------------------------------------------------------------------
-- 8. TRIGGERS: updated_at
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists workspaces_updated_at on public.workspaces;
create trigger workspaces_updated_at
  before update on public.workspaces
  for each row execute function public.set_updated_at();

drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists tasks_updated_at on public.tasks;
create trigger tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. TRIGGER: auto-create profile on signup + first personal workspace
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  new_full_name text;
  base_slug text;
  final_slug text;
  idx int := 0;
begin
  new_full_name := coalesce(new.raw_user_meta_data ->> 'full_name', '');

  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new_full_name);

  base_slug := 'workspace-' || substr(new.id::text, 1, 8);
  final_slug := base_slug;
  while exists (select 1 from public.workspaces w where w.slug = final_slug) loop
    idx := idx + 1;
    final_slug := base_slug || '-' || idx::text;
  end loop;

  insert into public.workspaces (name, slug, description, owner_id)
  values ('My Workspace', final_slug, 'Your personal workspace', new.id);

  insert into public.workspace_members (workspace_id, user_id, role, status)
  select w.id, new.id, 'owner', 'active'
  from public.workspaces w
  where w.owner_id = new.id;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 10. TRIGGER: task completion timestamp
-- ----------------------------------------------------------------------------
create or replace function public.handle_task_status_change()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'done' and old.status is distinct from 'done' then
    new.completed_at = now();
  elsif new.status is distinct from 'done' then
    new.completed_at = null;
  end if;
  return new;
end;
$$;

drop trigger if exists tasks_status_change on public.tasks;
create trigger tasks_status_change
  before update on public.tasks
  for each row execute function public.handle_task_status_change();

-- ----------------------------------------------------------------------------
-- 11. HELPER FUNCTIONS
-- ----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.is_workspace_member(ws_id uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = ws_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  );
$$;

create or replace function public.workspace_role(ws_id uuid)
returns text
language sql
stable
security definer set search_path = public
as $$
  select wm.role
  from public.workspace_members wm
  where wm.workspace_id = ws_id
    and wm.user_id = auth.uid()
    and wm.status = 'active'
  limit 1;
$$;

create or replace function public.can_manage_workspace(ws_id uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select public.workspace_role(ws_id) in ('owner', 'admin');
$$;

-- ----------------------------------------------------------------------------
-- 12. ROW LEVEL SECURITY
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.activities enable row level security;
alter table public.notifications enable row level security;

-- PROFILES
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select using (true);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update" on public.profiles
  for update using (public.is_admin());

-- WORKSPACES
drop policy if exists "workspaces_select" on public.workspaces;
create policy "workspaces_select" on public.workspaces
  for select using (public.is_workspace_member(id));

drop policy if exists "workspaces_insert" on public.workspaces;
create policy "workspaces_insert" on public.workspaces
  for insert with check (auth.uid() = owner_id);

drop policy if exists "workspaces_update" on public.workspaces;
create policy "workspaces_update" on public.workspaces
  for update using (public.can_manage_workspace(id));

drop policy if exists "workspaces_delete" on public.workspaces;
create policy "workspaces_delete" on public.workspaces
  for delete using (auth.uid() = owner_id);

-- WORKSPACE MEMBERS
drop policy if exists "members_select" on public.workspace_members;
create policy "members_select" on public.workspace_members
  for select using (public.is_workspace_member(workspace_id) or user_id = auth.uid());

drop policy if exists "members_insert_self" on public.workspace_members;
create policy "members_insert_self" on public.workspace_members
  for insert with check (
    auth.uid() = user_id
    and status = 'active'
    and not exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = workspace_id and wm.user_id = auth.uid()
    )
  );

drop policy if exists "members_manage" on public.workspace_members;
create policy "members_manage" on public.workspace_members
  for all using (public.can_manage_workspace(workspace_id));

-- PROJECTS
drop policy if exists "projects_select" on public.projects;
create policy "projects_select" on public.projects
  for select using (public.is_workspace_member(workspace_id));

drop policy if exists "projects_insert" on public.projects;
create policy "projects_insert" on public.projects
  for insert with check (
    auth.uid() = created_by
    and public.workspace_role(workspace_id) in ('owner', 'admin', 'member')
  );

drop policy if exists "projects_update" on public.projects;
create policy "projects_update" on public.projects
  for update using (
    public.can_manage_workspace(workspace_id)
    or (public.is_workspace_member(workspace_id) and created_by = auth.uid())
  );

drop policy if exists "projects_delete" on public.projects;
create policy "projects_delete" on public.projects
  for delete using (public.can_manage_workspace(workspace_id));

-- TASKS
drop policy if exists "tasks_select" on public.tasks;
create policy "tasks_select" on public.tasks
  for select using (
    exists (
      select 1 from public.projects pr
      where pr.id = project_id
        and public.is_workspace_member(pr.workspace_id)
    )
  );

drop policy if exists "tasks_insert" on public.tasks;
create policy "tasks_insert" on public.tasks
  for insert with check (
    auth.uid() = created_by
    and exists (
      select 1 from public.projects pr
      where pr.id = project_id
        and public.workspace_role(pr.workspace_id) in ('owner', 'admin', 'member')
    )
  );

drop policy if exists "tasks_update" on public.tasks;
create policy "tasks_update" on public.tasks
  for update using (
    exists (
      select 1 from public.projects pr
      where pr.id = project_id
        and (
          public.can_manage_workspace(pr.workspace_id)
          or assignee_id = auth.uid()
          or created_by = auth.uid()
        )
    )
  );

drop policy if exists "tasks_delete" on public.tasks;
create policy "tasks_delete" on public.tasks
  for delete using (
    exists (
      select 1 from public.projects pr
      where pr.id = project_id
        and (
          public.can_manage_workspace(pr.workspace_id)
          or pr.created_by = auth.uid()
        )
    )
  );

-- ACTIVITIES
drop policy if exists "activities_select" on public.activities;
create policy "activities_select" on public.activities
  for select using (
    (workspace_id is not null and public.is_workspace_member(workspace_id))
    or user_id = auth.uid()
  );

drop policy if exists "activities_insert" on public.activities;
create policy "activities_insert" on public.activities
  for insert with check (auth.uid() = user_id);

-- NOTIFICATIONS
drop policy if exists "notifications_select" on public.notifications;
create policy "notifications_select" on public.notifications
  for select using (auth.uid() = user_id);

drop policy if exists "notifications_update" on public.notifications;
create policy "notifications_update" on public.notifications
  for update using (auth.uid() = user_id);

drop policy if exists "notifications_delete" on public.notifications;
create policy "notifications_delete" on public.notifications
  for delete using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 13. STORAGE BUCKETS (avatars + project files)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('project-files', 'project-files', false)
on conflict (id) do nothing;

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects
  for select using (bucket_id = 'avatars');

drop policy if exists "avatars_owner_write" on storage.objects;
create policy "avatars_owner_write" on storage.objects
  for insert with check (
    bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "project_files_member_read" on storage.objects;
create policy "project_files_member_read" on storage.objects
  for select using (bucket_id = 'project-files');

drop policy if exists "project_files_auth_write" on storage.objects;
create policy "project_files_auth_write" on storage.objects
  for insert with check (
    bucket_id = 'project-files' and auth.uid() is not null
  );

-- ----------------------------------------------------------------------------
-- 14. REALTIME (safe to re-run; skips tables already in the publication)
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'activities'
  ) then
    alter publication supabase_realtime add table public.activities;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;
end
$$;

-- ============================================================================
-- DONE. Your KAIROS Workspace database is ready.
-- ============================================================================
