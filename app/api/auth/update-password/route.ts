import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updatePasswordSchema, formatZodError } from "@/lib/validations";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = updatePasswordSchema.safeParse({ password: body?.password });
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const code = typeof body?.code === "string" ? body.code : "";
    if (!code) {
      return NextResponse.json(
        { error: "Missing recovery code. Please request a new reset link." },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Exchange the one-time recovery code from the email link for a session.
    // On success the session cookies are set for this user.
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) {
      return NextResponse.json(
        { error: "This reset link is invalid or has expired. Please request a new one." },
        { status: 400 }
      );
    }

    // Now the request is authenticated as the user; update the password.
    const { error: updateError } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });
    if (updateError) {
      return NextResponse.json(
        { error: updateError.message ?? "Failed to update password" },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}