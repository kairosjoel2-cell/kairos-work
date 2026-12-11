"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceRole, canWrite, canManageWorkspace } from "@/lib/access";
import { workspaceSchema, projectSchema, taskSchema, zodMessage } from "@/lib/validation";
import type { ActionResult, TaskStatus, TaskPriority } from "@/lib/types";

async function userId(): Promise<string | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.id ?? null;
}

async function logActivity(
  workspaceId: string,
  actorId: string,
  action: string,
  entityType: string,
  entityId: string | null
) {
  const supabase = createClient();
  await supabase.from("activities").insert({
    workspace_id: workspaceId,
    actor_id: actorId,
    action,
    entity_type: entityType,
    entity_id: entityId,
  });
}

async function notifyUsers(userIds: string[], title: string, body: string, link: string) {
  if (userIds.length === 0) return;
  const supabase = createClient();
  await supabase.from("notifications").insert(
    userIds.map((id) => ({ user_id: id, title, body, link }))
  );
}

/* ── Workspaces ──────────────────────────────────────────────────────────── */

export async function createWorkspaceAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = workspaceSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
  });
  if (!parsed.success) return { ok: false, error: zodMessage(parsed.error) };

  const supabase = createClient();
  const { data, error } = await supabase.rpc("create_workspace_with_owner", {
    p_name: parsed.data.name,
    p_description: parsed.data.description,
  });

  if (error) return { ok: false, error: "Could not create the workspace. Please try again." };

  revalidatePath("/workspaces");
  revalidatePath("/dashboard");
  return { ok: true, error: String(data) }; // error field carries new workspace id on success
}

export async function updateWorkspaceAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const wsId = String(formData.get("workspaceId") ?? "");
  const parsed = workspaceSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
  });
  if (!wsId || !parsed.success) return { ok: false, error: zodMessage(parsed.error) };

  const role = await getWorkspaceRole(wsId);
  if (!canManageWorkspace(role?.role)) {
    return { ok: false, error: "Only workspace owners and admins can edit the workspace." };
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("workspaces")
    .update({ name: parsed.data.name, description: parsed.data.description, updated_at: new Date().toISOString() })
    .eq("id", wsId);

  if (error) return { ok: false, error: "Could not update the workspace." };

  revalidatePath(`/workspaces/${wsId}`);
  revalidatePath("/workspaces");
  return { ok: true };
}

export async function deleteWorkspaceAction(formData: FormData): Promise<void> {
  const wsId = String(formData.get("workspaceId") ?? "");
  if (!wsId) return;

  const role = await getWorkspaceRole(wsId);
  if (!role || role.role !== "owner") return;

  const supabase = createClient();
  await supabase.from("workspaces").delete().eq("id", wsId);

  revalidatePath("/workspaces");
  revalidatePath("/dashboard");
}

/* ── Members & invites ───────────────────────────────────────────────────── */

export async function inviteMemberAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const { inviteMemberSchema, zodMessage: zm } = await import("@/lib/validation");
  const parsed = inviteMemberSchema.safeParse({
    workspaceId: formData.get("workspaceId"),
    email: formData.get("email"),
    role: formData.get("role") ?? "member",
  });
  if (!parsed.success) return { ok: false, error: zm(parsed.error) };

  const role = await getWorkspaceRole(parsed.data.workspaceId);
  if (!canManageWorkspace(role?.role)) {
    return { ok: false, error: "Only workspace owners and admins can invite members." };
  }

  const supabase = createClient();

  // Prevent duplicate invites for existing members by email lookup via admin edge is not
  // available client-side; RLS prevents inserting a duplicate membership. Check invites too.
  const { data: existingInvite } = await supabase
    .from("invites")
    .select("id, status")
    .eq("workspace_id", parsed.data.workspaceId)
    .eq("email", parsed.data.email)
    .maybeSingle();

  if (existingInvite && existingInvite.status === "pending") {
    return { ok: false, error: "An invite for this email is already pending." };
  }

  const { data: invite, error } = await supabase
    .from("invites")
    .insert({
      workspace_id: parsed.data.workspaceId,
      email: parsed.data.email,
      role: parsed.data.role,
      invited_by: (await userId())!,
      status: "pending",
    })
    .select("token")
    .single();

  if (error || !invite) return { ok: false, error: "Could not create the invite." };

  await logActivity(
    parsed.data.workspaceId,
    (await userId())!,
    `invited ${parsed.data.email} as ${parsed.data.role}`,
    "invite",
    null
  );

  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "";
  return { ok: true, error: `${origin}/workspaces/join/${invite.token}` };
}

export async function revokeInviteAction(formData: FormData): Promise<void> {
  const inviteId = String(formData.get("inviteId") ?? "");
  if (!inviteId) return;
  const supabase = createClient();
  await supabase.rpc("revoke_invite", { p_invite_id: inviteId });
  revalidatePath("/workspaces");
}

export async function updateMemberRoleAction(formData: FormData): Promise<void> {
  const wsId = String(formData.get("workspaceId") ?? "");
  const memberId = String(formData.get("memberId") ?? "");
  const newRole = String(formData.get("role") ?? "member") as "owner" | "admin" | "member" | "viewer";
  if (!wsId || !memberId) return;

  const role = await getWorkspaceRole(wsId);
  if (role?.role !== "owner") return; // only owners change roles

  const supabase = createClient();
  await supabase.from("workspace_members").update({ role: newRole }).eq("id", memberId);

  revalidatePath(`/workspaces/${wsId}`);
}

export async function removeMemberAction(formData: FormData): Promise<void> {
  const wsId = String(formData.get("workspaceId") ?? "");
  const memberId = String(formData.get("memberId") ?? "");
  if (!wsId || !memberId) return;

  const role = await getWorkspaceRole(wsId);
  if (!canManageWorkspace(role?.role)) return;

  const supabase = createClient();
  await supabase.from("workspace_members").delete().eq("id", memberId).neq("role", "owner");

  revalidatePath(`/workspaces/${wsId}`);
}

/* ── Projects ────────────────────────────────────────────────────────────── */

export async function createProjectAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = projectSchema.safeParse({
    workspaceId: formData.get("workspaceId"),
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    deadline: formData.get("deadline") ?? undefined,
    status: formData.get("status") ?? "planning",
  });
  if (!parsed.success) return { ok: false, error: zodMessage(parsed.error) };

  const role = await getWorkspaceRole(parsed.data.workspaceId);
  if (!canWrite(role?.role)) {
    return { ok: false, error: "You do not have permission to create projects here." };
  }

  const supabase = createClient();
  const actor = (await userId())!;
  const { data: project, error } = await supabase
    .from("projects")
    .insert({
      workspace_id: parsed.data.workspaceId,
      name: parsed.data.name,
      description: parsed.data.description,
      deadline: parsed.data.deadline,
      status: parsed.data.status,
      created_by: actor,
    })
    .select("id")
    .single();

  if (error || !project) return { ok: false, error: "Could not create the project." };

  await logActivity(parsed.data.workspaceId, actor, `created project “${parsed.data.name}”`, "project", project.id);

  revalidatePath("/projects");
  revalidatePath(`/workspaces/${parsed.data.workspaceId}`);
  revalidatePath("/dashboard");
  return { ok: true, error: project.id };
}

export async function updateProjectAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const projectId = String(formData.get("projectId") ?? "");
  const parsed = projectSchema.safeParse({
    workspaceId: formData.get("workspaceId"),
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    deadline: formData.get("deadline") ?? undefined,
    status: formData.get("status") ?? "planning",
  });
  if (!projectId || !parsed.success) return { ok: false, error: zodMessage(parsed.error) };

  const role = await getWorkspaceRole(parsed.data.workspaceId);
  if (!canWrite(role?.role)) {
    return { ok: false, error: "You do not have permission to edit projects here." };
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("projects")
    .update({
      name: parsed.data.name,
      description: parsed.data.description,
      deadline: parsed.data.deadline,
      status: parsed.data.status,
    })
    .eq("id", projectId);

  if (error) return { ok: false, error: "Could not update the project." };

  await logActivity(parsed.data.workspaceId, (await userId())!, `updated project “${parsed.data.name}”`, "project", projectId);

  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/dashboard");
  return { ok: true, error: projectId };
}

export async function deleteProjectAction(formData: FormData): Promise<void> {
  const projectId = String(formData.get("projectId") ?? "");
  const wsId = String(formData.get("workspaceId") ?? "");
  if (!projectId || !wsId) return;

  const role = await getWorkspaceRole(wsId);
  if (!role || (role.role !== "owner" && role.role !== "admin")) return;

  const supabase = createClient();
  await supabase.from("projects").delete().eq("id", projectId);

  revalidatePath("/projects");
  revalidatePath("/dashboard");
}

/* ── Tasks ───────────────────────────────────────────────────────────────── */

export async function createTaskAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = taskSchema.safeParse({
    projectId: formData.get("projectId"),
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    priority: formData.get("priority") ?? "medium",
    status: formData.get("status") ?? "todo",
    dueDate: formData.get("dueDate") ?? undefined,
    assigneeId: formData.get("assigneeId") ?? "",
  });
  if (!parsed.success) return { ok: false, error: zodMessage(parsed.error) };

  const supabase = createClient();

  // Verify caller can write in the project's workspace (server-side + RLS).
  const { data: project } = await supabase
    .from("projects")
    .select("id, workspace_id, name")
    .eq("id", parsed.data.projectId)
    .single();

  if (!project) return { ok: false, error: "Project not found or not accessible." };

  const role = await getWorkspaceRole(project.workspace_id);
  if (!canWrite(role?.role)) {
    return { ok: false, error: "You do not have permission to create tasks here." };
  }

  const actor = (await userId())!;
  const { data: task, error } = await supabase
    .from("tasks")
    .insert({
      project_id: parsed.data.projectId,
      title: parsed.data.title,
      description: parsed.data.description,
      priority: parsed.data.priority,
      status: parsed.data.status,
      due_date: parsed.data.dueDate,
      assignee_id: parsed.data.assigneeId,
      created_by: actor,
    })
    .select("id")
    .single();

  if (error || !task) return { ok: false, error: "Could not create the task." };

  await logActivity(project.workspace_id, actor, `added task “${parsed.data.title}” to “${project.name}”`, "task", task.id);

  if (parsed.data.assigneeId && parsed.data.assigneeId !== actor) {
    await notifyUsers(
      [parsed.data.assigneeId],
      "New task assigned",
      `You were assigned “${parsed.data.title}” in “${project.name}”.`,
      `/tasks?highlight=${task.id}`
    );
  }

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  revalidatePath(`/projects/${parsed.data.projectId}`);
  return { ok: true, error: task.id };
}

export async function updateTaskStatusAction(formData: FormData): Promise<void> {
  const taskId = String(formData.get("taskId") ?? "");
  const status = String(formData.get("status") ?? "todo") as TaskStatus;
  if (!taskId) return;

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  // RLS restricts this update to writer roles or the assignee.
  const { error } = await supabase.from("tasks").update({ status }).eq("id", taskId);
  if (error) return;

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
}

export async function updateTaskPriorityAction(formData: FormData): Promise<void> {
  const taskId = String(formData.get("taskId") ?? "");
  const priority = String(formData.get("priority") ?? "medium") as TaskPriority;
  if (!taskId) return;

  const supabase = createClient();
  await supabase.from("tasks").update({ priority }).eq("id", taskId);

  revalidatePath("/tasks");
}

export async function updateTaskAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const taskId = String(formData.get("taskId") ?? "");
  const parsed = taskSchema.safeParse({
    projectId: formData.get("projectId"),
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    priority: formData.get("priority") ?? "medium",
    status: formData.get("status") ?? "todo",
    dueDate: formData.get("dueDate") ?? undefined,
    assigneeId: formData.get("assigneeId") ?? "",
  });
  if (!taskId || !parsed.success) return { ok: false, error: zodMessage(parsed.error) };

  const supabase = createClient();
  const { data: project } = await supabase
    .from("projects")
    .select("workspace_id, name")
    .eq("id", parsed.data.projectId)
    .single();

  if (!project) return { ok: false, error: "Project not found or not accessible." };

  const role = await getWorkspaceRole(project.workspace_id);
  if (!canWrite(role?.role)) {
    return { ok: false, error: "You do not have permission to edit tasks here." };
  }

  const { error } = await supabase
    .from("tasks")
    .update({
      title: parsed.data.title,
      description: parsed.data.description,
      priority: parsed.data.priority,
      status: parsed.data.status,
      due_date: parsed.data.dueDate,
      assignee_id: parsed.data.assigneeId,
    })
    .eq("id", taskId);

  if (error) return { ok: false, error: "Could not update the task." };

  revalidatePath("/tasks");
  revalidatePath(`/projects/${parsed.data.projectId}`);
  return { ok: true, error: taskId };
}

export async function deleteTaskAction(formData: FormData): Promise<void> {
  const taskId = String(formData.get("taskId") ?? "");
  if (!taskId) return;

  const supabase = createClient();
  // RLS restricts deletion to owner/admin roles via project join.
  await supabase.from("tasks").delete().eq("id", taskId);

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
}

/* ── Notifications ───────────────────────────────────────────────────────── */

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const notificationId = String(formData.get("notificationId") ?? "");
  if (!notificationId) return;

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("notifications").update({ read: true }).eq("id", notificationId).eq("user_id", user.id);

  revalidatePath("/notifications");
}

export async function markAllNotificationsReadAction(): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);

  revalidatePath("/notifications");
}