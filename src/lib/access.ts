import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { MemberRole } from "@/lib/types";

export interface AccessContext {
  userId: string;
  role: MemberRole;
}

/**
 * Returns the caller's role in the workspace, or null when not a member.
 * Runs on the server with the user's cookie-bound client, so the result is
 * backed by RLS-visible rows. All mutating actions re-check here *and*
 * rely on database RLS as the final authority.
 */
export async function getWorkspaceRole(workspaceId: string): Promise<AccessContext | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) return null;
  return { userId: user.id, role: data.role as MemberRole };
}

export function canWrite(role: MemberRole | undefined | null): boolean {
  return role === "owner" || role === "admin" || role === "member";
}

export function canManageWorkspace(role: MemberRole | undefined | null): boolean {
  return role === "owner" || role === "admin";
}

export async function requireUser() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}
