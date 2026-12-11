import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { projectSchema, formatZodError } from "@/lib/validations";

type Ctx = { params: { id: string } };

async function getMembership(supabase: any, workspaceId: string, userId: string) {
  const { data } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .eq("status", "active")
    .single();
  return data;
}

export async function GET(_request: NextRequest, ctx: Ctx) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: project } = await supabase
      .from("projects")
      .select("*")
      .eq("id", ctx.params.id)
      .single();

    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const membership = await getMembership(supabase, project.workspace_id, user.id);
    if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    return NextResponse.json({ project });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json().catch(() => null);
    const parsed = projectSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { data: project } = await supabase
      .from("projects")
      .select("*")
      .eq("id", ctx.params.id)
      .single();
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const membership = await getMembership(supabase, project.workspace_id, user.id);
    const canManage = membership?.role === "owner" || membership?.role === "admin";
    const isCreator = project.created_by === user.id;

    if (!canManage && !isCreator) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updates: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) updates.name = parsed.data.name;
    if (parsed.data.description !== undefined)
      updates.description = parsed.data.description || null;
    if (parsed.data.status !== undefined) updates.status = parsed.data.status;
    if (parsed.data.deadline !== undefined) updates.deadline = parsed.data.deadline || null;

    const { data: updated, error } = await supabase
      .from("projects")
      .update(updates)
      .eq("id", ctx.params.id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await supabase.from("activities").insert({
      user_id: user.id,
      workspace_id: project.workspace_id,
      project_id: project.id,
      action: "updated_project",
      entity_type: "project",
      entity_id: project.id,
      metadata: { name: updated.name },
    });

    return NextResponse.json({ project: updated });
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

    const { data: project } = await supabase
      .from("projects")
      .select("*")
      .eq("id", ctx.params.id)
      .single();
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const membership = await getMembership(supabase, project.workspace_id, user.id);
    const canManage = membership?.role === "owner" || membership?.role === "admin";

    if (!canManage && project.created_by !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { error } = await supabase.from("projects").delete().eq("id", ctx.params.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await supabase.from("activities").insert({
      user_id: user.id,
      workspace_id: project.workspace_id,
      action: "deleted_project",
      entity_type: "project",
      entity_id: project.id,
      metadata: { name: project.name },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}