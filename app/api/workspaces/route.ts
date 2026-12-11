import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { workspaceSchema, formatZodError } from "@/lib/validations";
import { slugify } from "@/lib/utils";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: memberships, error: mErr } = await supabase
      .from("workspace_members")
      .select("workspace_id, role")
      .eq("user_id", user.id)
      .eq("status", "active");

    if (mErr) return NextResponse.json({ error: mErr.message }, { status: 500 });

    const ids = (memberships ?? []).map((m) => m.workspace_id);
    if (ids.length === 0) return NextResponse.json({ workspaces: [] });

    const { data, error } = await supabase
      .from("workspaces")
      .select("*")
      .in("id", ids)
      .order("created_at", { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const roleByWs = new Map(
      (memberships ?? []).map((m) => [m.workspace_id, m.role as string])
    );

    const workspaces = (data ?? []).map((w) => ({
      ...w,
      myRole: roleByWs.get(w.id) ?? "viewer",
    }));

    return NextResponse.json({ workspaces });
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
    const parsed = workspaceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { data: workspace, error } = await supabase
      .from("workspaces")
      .insert({
        name: parsed.data.name,
        slug: slugify(parsed.data.name),
        description: parsed.data.description || null,
        owner_id: user.id,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const { error: memberError } = await supabase
      .from("workspace_members")
      .insert({ workspace_id: workspace.id, user_id: user.id, role: "owner", status: "active" });

    if (memberError) {
      return NextResponse.json({ error: memberError.message }, { status: 500 });
    }

    await supabase.from("activities").insert({
      user_id: user.id,
      workspace_id: workspace.id,
      action: "created_workspace",
      entity_type: "workspace",
      entity_id: workspace.id,
      metadata: { name: workspace.name },
    });

    return NextResponse.json({ workspace: { ...workspace, myRole: "owner" } }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}