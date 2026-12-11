import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { workspaceSchema, formatZodError } from "@/lib/validations";

type Ctx = { params: { id: string } };

export async function PATCH(request: NextRequest, ctx: Ctx) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json().catch(() => null);

    // Role change on a member
    if (body?.memberId && body?.role) {
      const { data: myRole } = await supabase
        .from("workspace_members")
        .select("role")
        .eq("workspace_id", ctx.params.id)
        .eq("user_id", user.id)
        .eq("status", "active")
        .single();

      if (!myRole || (myRole.role !== "owner" && myRole.role !== "admin")) {
        return NextResponse.json({ error: "Only owners and admins can change roles" }, { status: 403 });
      }

      const role = String(body.role);
      if (!["owner", "admin", "member", "viewer"].includes(role)) {
        return NextResponse.json({ error: "Invalid role" }, { status: 400 });
      }

      const { error } = await supabase
        .from("workspace_members")
        .update({ role })
        .eq("id", String(body.memberId))
        .eq("workspace_id", ctx.params.id);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    // Workspace metadata update
    const parsed = workspaceSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { data: workspace } = await supabase
      .from("workspaces")
      .select("owner_id")
      .eq("id", ctx.params.id)
      .single();

    if (!workspace) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });

    if (workspace.owner_id !== user.id) {
      return NextResponse.json({ error: "Only the owner can edit the workspace" }, { status: 403 });
    }

    const updates: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) updates.name = parsed.data.name;
    if (parsed.data.description !== undefined)
      updates.description = parsed.data.description || null;

    const { data: updated, error } = await supabase
      .from("workspaces")
      .update(updates)
      .eq("id", ctx.params.id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ workspace: updated });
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

    const { data: workspace } = await supabase
      .from("workspaces")
      .select("owner_id, name")
      .eq("id", ctx.params.id)
      .single();

    if (!workspace) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });

    if (workspace.owner_id !== user.id) {
      return NextResponse.json({ error: "Only the owner can delete the workspace" }, { status: 403 });
    }

    const { error } = await supabase.from("workspaces").delete().eq("id", ctx.params.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}