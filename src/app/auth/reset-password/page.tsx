import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { resetPasswordAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";

export const metadata: Metadata = { title: "Set a new password" };

export default async function ResetPasswordPage() {
  // Only reachable via the email recovery link, which establishes a session
  // that authorizes a password update.
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/auth/reset-password");

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">Set a new password</h1>
      <p className="mb-6 mt-1.5 text-sm text-ink-400">
        Choose a strong password. It must include a letter and a number.
      </p>

      <ActionForm
        action={resetPasswordAction}
        fields={[
          { name: "password", label: "New password", type: "password", required: true, placeholder: "••••••••", autoComplete: "new-password" },
          { name: "confirm", label: "Confirm password", type: "password", required: true, placeholder: "••••••••", autoComplete: "new-password" },
        ]}
        submitLabel="Update password"
        pendingLabel="Updating…"
        submitClassName="btn-primary w-full"
      />
    </div>
  );
}
