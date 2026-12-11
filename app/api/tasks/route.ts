import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { taskSchema, formatZodError } from "@/lib/validations";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const params = new URL(request.url).searchParams;
    const projectId = params.get("projectId");

    let query = supabase
      .from("tasks")
      .select("*, assignee:profiles!tasks_assignee_id_fkey(id, email, full_name, avatar_url)")
      .order("created_at", { ascending: false });

    if (projectId) query = query.eq("project_id", projectId);

    const { data, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ tasks: data });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json().catch(() => null);
    const parsed = taskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const projectId = typeof body?.projectId === "string" ? body.projectId : "";
    const { data: project } = await supabase
      .from("projects")
      .select("id, workspace_id")
      .eq("id", projectId)
      .single();

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Server-side membership + role check (viewer cannot create tasks)
    const { data: membership } = await supabase
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", project.workspace_id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (!membership || membership.role === "viewer") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { data: task, error } = await supabase
      .from("tasks")
      .insert({
        project_id: projectId,
        title: parsed.data.title,
        description: parsed.data.description || null,
        status: parsed.data.status,
        priority: parsed.data.priority,
        due_date: parsed.data.dueDate || null,
        assignee_id: parsed.data.assigneeId || null,
        created_by: user.id,
      })
      .select("*, assignee:profiles!tasks_assignee_id_fkey(id, email, full_name, avatar_url)")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await supabase.from("activities").insert({
      user_id: user.id,
      workspace_id: project.workspace_id,
      project_id: projectId,
      action: "created_task",
      entity_type: "task",
      entity_id: task.id,
      metadata: { name: task.title },
    });

    // Notify assignee when it is not the creator
    if (task.assignee_id && task.assignee_id !== user.id) {
      await supabase.from("notifications").insert({
        user_id: task.assignee_id,
        title: "New task assigned",
        body: `${parsed.data.title}`,
        type: "task_assigned",
        link: `/tasks`,
      });
    }

    return NextResponse.json({ task }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}