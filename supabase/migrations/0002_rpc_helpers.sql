-- ═══════════════════════════════════════════════════════════════════════════
-- KAIROS Workspace — RPC helpers
-- Atomic, race-free operations that client code calls via supabase.rpc().
-- ═══════════════════════════════════════════════════════════════════════════

-- ── Create workspace + insert creator as owner in one atomic step ──────────
create or replace function public.create_workspace_with_owner(p_name text, p_description text default null)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_ws uuid;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;
  if p_name is null or btrim(p_name) = '' or char_length(btrim(p_name)) > 80 then
    raise exception 'invalid_workspace_name';
  end if;

  insert into public.workspaces (name, description, owner_id)
  values (btrim(p_name), p_description, v_user)
  returning id into v_ws;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_ws, v_user, 'owner')
  on conflict (workspace_id, user_id) do nothing;

  insert into public.activities (workspace_id, actor_id, action, entity_type, entity_id)
  values (v_ws, v_user, 'created the workspace', 'workspace', v_ws);

  return v_ws;
end;
$$;

-- ── Accept an invite by token: idempotent, inserts membership if absent ────
create or replace function public.accept_workspace_invite(p_token text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_inv record;
  v_ws uuid;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;

  select * into v_inv
  from public.invites
  where token = p_token and status = 'pending'
  for update;

  if not found then
    raise exception 'invite_not_found_or_used';
  end if;

  -- A forwarded invite URL must not let a different account join.
  if not exists (
    select 1 from auth.users u
    where u.id = v_user and lower(u.email) = lower(v_inv.email)
  ) then
    raise exception 'invite_email_mismatch';
  end if;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_inv.workspace_id, v_user, v_inv.role)
  on conflict (workspace_id, user_id) do update set role = excluded.role;

  update public.invites set status = 'accepted' where id = v_inv.id returning workspace_id into v_ws;

  insert into public.activities (workspace_id, actor_id, action, entity_type, entity_id)
  values (v_ws, v_user, 'joined the workspace', 'workspace', v_ws);

  return v_ws;
end;
$$;


-- ── Task status updates: writers or the assigned user, status column only ──
create or replace function public.update_task_status(p_task_id uuid, p_status public.task_status)
returns void
language plpgsql security definer set search_path = ''
as $fn$
declare
  v_user uuid := auth.uid();
  v_workspace uuid;
  v_assignee uuid;
  v_role public.member_role;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;

  select pr.workspace_id, t.assignee_id
    into v_workspace, v_assignee
  from public.tasks t
  join public.projects pr on pr.id = t.project_id
  where t.id = p_task_id;

  if not found then
    raise exception 'task_not_found';
  end if;

  v_role := public.my_workspace_role(v_workspace);
  if not (
    coalesce(v_role in ('owner','admin','member'), false)
    or (v_assignee = v_user and v_role is not null)
  ) then
    raise exception 'insufficient_permission';
  end if;

  update public.tasks set status = p_status where id = p_task_id;
end;
$fn$;


-- ── Assignment notification: authenticated workspace writer only ──────────
create or replace function public.notify_task_assignee(p_task_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $fn$
declare
  v_user uuid := auth.uid();
  v_assignee uuid;
  v_task_title text;
  v_project_name text;
  v_workspace uuid;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;

  select t.assignee_id, t.title, pr.name, pr.workspace_id
    into v_assignee, v_task_title, v_project_name, v_workspace
  from public.tasks t
  join public.projects pr on pr.id = t.project_id
  where t.id = p_task_id;

  if not found then
    raise exception 'task_not_found';
  end if;

  if not coalesce(public.my_workspace_role(v_workspace) in ('owner','admin','member'), false) then
    raise exception 'insufficient_permission';
  end if;

  if v_assignee is not null and v_assignee <> v_user then
    insert into public.notifications (user_id, title, body, link)
    values (
      v_assignee,
      'New task assigned',
      'You were assigned "' || v_task_title || '" in "' || v_project_name || '".',
      '/tasks?highlight=' || p_task_id::text
    );
  end if;
end;
$fn$;

-- ── Revoke a pending invite (owner/admin only, enforced here) ───────────────
create or replace function public.revoke_invite(p_invite_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_inv record;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;

  select * into v_inv from public.invites where id = p_invite_id;
  if not found then
    raise exception 'invite_not_found';
  end if;

  if not exists (
    select 1 from public.workspace_members
    where workspace_id = v_inv.workspace_id and user_id = v_user and role in ('owner','admin')
  ) then
    raise exception 'insufficient_permission';
  end if;

  delete from public.invites where id = p_invite_id and status = 'pending';
end;
$$;

-- ── Platform bootstrap: promote the first ever user to platform admin ──────
-- Run once after the first registration if you want an admin without SQL.
create or replace function public.promote_first_admin()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_count int;
begin
  select count(*) into v_count from public.profiles where role = 'admin';
  if v_count = 0 then
    update public.profiles
    set role = 'admin'
    where id = (
      select p.id from public.profiles p
      join auth.users u on u.id = p.id
      order by u.created_at asc
      limit 1
    );
  end if;
end;
$$;

-- ── Deadline reminder fan-out (server cron / admin trigger) ─────────────────
-- Creates a notification for each assignee whose task is due within 24h
-- and who has not already been reminded for that task.
create or replace function public.generate_deadline_notifications()
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  v_inserted int := 0;
begin
  with due_tasks as (
    select t.id, t.title, t.assignee_id
    from public.tasks t
    where t.assignee_id is not null
      and t.status <> 'done'
      and t.due_date is not null
      and t.due_date between current_date and current_date + 1
      and not exists (
        select 1 from public.notifications n
        where n.user_id = t.assignee_id
          and n.link = '/tasks?highlight=' || t.id::text
          and n.created_at > now() - interval '20 hours'
      )
  )
  insert into public.notifications (user_id, title, body, link)
  select assignee_id, 'Task due soon', '“' || title || '” is due within the next 24 hours.', '/tasks?highlight=' || id::text
  from due_tasks;

  get diagnostics v_inserted = row_count;
  return v_inserted;
end;
$$;


-- Explicit function privileges. SECURITY DEFINER functions must never inherit
-- PostgreSQL's default EXECUTE grant to PUBLIC.
revoke all on function public.create_workspace_with_owner(text, text) from public, anon;
revoke all on function public.accept_workspace_invite(text) from public, anon;
revoke all on function public.revoke_invite(uuid) from public, anon;
revoke all on function public.update_task_status(uuid, public.task_status) from public, anon;
revoke all on function public.notify_task_assignee(uuid) from public, anon;
grant execute on function public.create_workspace_with_owner(text, text) to authenticated;
grant execute on function public.accept_workspace_invite(text) to authenticated;
grant execute on function public.revoke_invite(uuid) to authenticated;
grant execute on function public.update_task_status(uuid, task_status) to authenticated;
grant execute on function public.notify_task_assignee(uuid) to authenticated;

-- Bootstrap and scheduled fan-out are administrative operations, not public RPCs.
revoke all on function public.promote_first_admin() from public, anon, authenticated;
revoke all on function public.generate_deadline_notifications() from public, anon, authenticated;
grant execute on function public.promote_first_admin() to service_role;
grant execute on function public.generate_deadline_notifications() to service_role;
