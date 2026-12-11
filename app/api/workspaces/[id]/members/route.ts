import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { inviteSchema, formatZodError } from "@/lib/validations";

type Ctx = { params: { id: string } };

export async function GET(_request: NextRequest, ctx: Ctx) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: membership } = await supabase
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", ctx.params.id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { data: members } = await supabase
      .from("workspace_members")
      .select("id, user_id, role, status, invited_email, created_at, profile:profiles!workspace_members_user_id_fkey(id, email, full_name, avatar_url)")
      .eq("workspace_id", ctx.params.id);

    return NextResponse.json({ members });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest, ctx: Ctx) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json().catch(() => null);
    const parsed = inviteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    // Only owner/admin can invite
    const { data: myRole } = await supabase
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", ctx.params.id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .single();

    if (!myRole || (myRole.role !== "owner" && myRole.role !== "admin")) {
      return NextResponse.json({ error: "Only owners and admins can invite members" }, { status: 403 });
    }

    const email = parsed.data.email.toLowerCase();

    // Find target user by email
    const { data: targetProfile } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", email)
      .single();

    if (!targetProfile) {
      return NextResponse.json(
        { error: "No KAIROS account found with that email. Ask them to register first." },
        { status: 404 }
      );
    }

    const { data: existing } = await supabase
      .from("workspace_members")
      .select("id")
      .eq("workspace_id", ctx.params.id)
      .eq("user_id", targetProfile.id)
      .single();

    if (existing) {
      return NextResponse.json({ error: "This person is already a member" }, { status: 409 });
    }

    const { data: member, error } = await supabase
      .from("workspace_members")
      .insert({
        workspace_id: ctx.params.id,
        user_id: targetProfile.id,
        role: parsed.data.role,
        invited_by: user.id,
        invited_email: email,
        status: "active",
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await supabase.from("notifications").insert({
      user_id: targetProfile.id,
      title: "Added to a workspace",
      body: "You have been added as a team member.",
      type: "workspace",
      link: "/workspaces",
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}