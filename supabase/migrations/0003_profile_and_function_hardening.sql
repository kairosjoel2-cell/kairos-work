-- Tighten profile column privileges and pin remaining function search paths.
-- Users may edit profile presentation fields, never their platform role.

revoke update, delete on public.profiles from authenticated;
grant update (full_name, avatar_url, updated_at) on public.profiles to authenticated;

alter function public.project_progress(uuid) set search_path = '';
alter function public.touch_task_completion() set search_path = '';
alter function public.touch_updated_at() set search_path = '';
