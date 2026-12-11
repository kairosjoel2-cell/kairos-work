import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { taskSchema, formatZodError } from "@/lib/validations";

type Ctx = { params: { id: string } };

export async function PATCH(request: NextRequest, ctx: Ctx) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json().catch(() => null);
    const parsed = taskSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { data: task } = await supabase
      .from("tasks")
      .select("*, project:projects!inner(workspace_id, created_by)")
      .eq("id", ctx.params.id)
      .single();

    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    const { data: membership } = await supabase
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", (task.project as any).workspace_id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    const canManage = membership?.role === "owner" || membership?.role === "admin";
    const isAssigneeOrCreator =
      task.assignee_id === user.id || task.created_by === user.id;

    if (!canManage && !isAssigneeOrCreator) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updates: Record<string, unknown> = {};
    if (parsed.data.title !== undefined) updates.title = parsed.data.title;
    if (parsed.data.description !== undefined)
      updates.description = parsed.data.description || null;
    if (parsed.data.status !== undefined) updates.status = parsed.data.status;
    if (parsed.data.priority !== undefined) updates.priority = parsed.data.priority;
    if (parsed.data.dueDate !== undefined) updates.due_date = parsed.data.dueDate || null;
    if (parsed.data.assigneeId !== undefined)
      updates.assignee_id = parsed.data.assigneeId || null;

    const { data: updated, error } = await supabase
      .from("tasks")
      .update(updates)
      .eq("id", ctx.params.id)
      .select("*, assignee:profiles!tasks_assignee_id_fkey(id, email, full_name, avatar_url)")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const wasDone = task.status === "done";
    const isDone = updated.status === "done";

    if (!wasDone && isDone) {
      await supabase.from("activities").insert({
        user_id: user.id,
        workspace_id: (task.project as any).workspace_id,
        project_id: task.project_id,
        action: "completed_task",
        entity_type: "task",
        entity_id: task.id,
        metadata: { name: updated.title },
      });

      if (task.created_by !== user.id) {
        await supabase.from("notifications").insert({
          user_id: task.created_by,
          title: "Task completed",
          body: updated.title,
          type: "task_completed",
          link: "/tasks",
        });
      }
    }

    // Notify when a new assignee is set by someone else
    if (
      parsed.data.assigneeId &&
      parsed.data.assigneeId !== task.assignee_id &&
      parsed.data.assigneeId !== user.id
    ) {
      await supabase.from("notifications").insert({
        user_id: parsed.data.assigneeId,
        title: "New task assigned",
        body: updated.title,
        type: "task_assigned",
        link: "/tasks",
      });
    }

    return NextResponse.json({ task: updated });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, ctx: Ctx) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: task } = await supabase
      .from("tasks")
      .select("*, project:projects!inner(workspace_id, created_by)")
      .eq("id", ctx.params.id)
      .single();

    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    const { data: membership } = await supabase
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", (task.project as any).workspace_id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    const canManage = membership?.role === "owner" || membership?.role === "admin";

    if (!canManage && task.created_by !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { error } = await supabase.from("tasks").delete().eq("id", ctx.params.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await supabase.from("activities").insert({
      user_id: user.id,
      workspace_id: (task.project as any).workspace_id,
      project_id: task.project_id,
      action: "deleted_task",
      entity_type: "task",
      entity_id: task.id,
      metadata: { name: task.title },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}