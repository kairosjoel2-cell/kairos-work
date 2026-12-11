import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { PageHeader, formatDate } from "@/components/ui";
import { updateProfileAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url, role, created_at")
    .eq("id", user.id)
    .single();

  return (
    <AppShell title="Settings">
      <PageHeader title="Settings" subtitle="Manage your profile and account." />

      <div className="max-w-2xl space-y-6">
        {/* Profile card */}
        <section aria-label="Account summary" className="panel flex items-center gap-4 p-6">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-accent-500 to-accent-600 font-display text-xl font-semibold text-white">
            {(profile?.full_name || user.email || "K").trim()[0]?.toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold">{profile?.full_name || "Member"}</p>
            <p className="truncate text-sm text-ink-400">{user.email}</p>
            <p className="mt-1 text-xs text-ink-500">
              {profile?.role === "admin" ? "Platform admin · " : ""}
              Member since {formatDate(profile?.created_at)}
            </p>
          </div>
        </section>

        {/* Edit profile */}
        <section aria-label="Edit profile" className="panel p-6 sm:p-8">
          <h3 className="mb-4 font-display text-base font-semibold">Profile details</h3>
          <ActionForm
            action={updateProfileAction}
            fields={[
              { name: "fullName", label: "Full name", type: "text", required: true, defaultValue: profile?.full_name ?? "" },
              {
                name: "avatarUrl",
                label: "Avatar URL (optional)",
                type: "url",
                placeholder: "https://example.com/avatar.png",
                defaultValue: profile?.avatar_url ?? "",
              },
            ]}
            submitLabel="Save profile"
            pendingLabel="Saving…"
          />
        </section>

        <section aria-label="Security" className="panel p-6 sm:p-8">
          <h3 className="mb-1 font-display text-base font-semibold">Security</h3>
          <p className="text-sm text-ink-400">
            To change your password, use the{" "}
            <a href="/forgot-password" className="text-accent-300 hover:text-accent-400">password recovery flow</a>. Sessions
            are managed with secure, HTTP-only cookies via Supabase Auth.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
