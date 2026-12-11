import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { registerSchema, formatZodError } from "@/lib/validations";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { fullName, email, password } = parsed.data;
    const supabase = await createClient();

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/login`,
      },
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message ?? "Registration failed" },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, needsConfirmation: !data.session });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}