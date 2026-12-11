import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { acceptInviteAction } from "@/app/actions/data";
import { ROLE_LABELS, type MemberRole } from "@/lib/types";

export const metadata: Metadata = { title: "Join workspace" };
export const dynamic = "force-dynamic";

interface PageProps {
  params: { token: string };
}

export default async function JoinPage({ params }: PageProps) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    // Middleware will bounce anonymous users to login; be explicit anyway.
    redirect(`/login?next=${encodeURIComponent(`/workspaces/join/${params.token}`)}`);
  }

  const { data: invite } = await supabase
    .from("invites")
    .select("id, email, role, workspace_id, status, workspaces(name)")
    .eq("token", params.token)
    .maybeSingle();

  if (!invite || invite.status !== "pending") {
    return (
      <AppShell title="Join workspace">
        <div className="panel mx-auto max-w-md p-8 text-center">
          <h1 className="font-display text-xl font-semibold">Invite unavailable</h1>
          <p className="mt-2 text-sm text-ink-400">
            This invite link is invalid, expired or has already been used.
          </p>
        </div>
      </AppShell>
    );
  }

  const ws = Array.isArray(invite.workspaces) ? invite.workspaces[0] : invite.workspaces;

  return (
    <AppShell title="Join workspace">
      <div className="panel mx-auto max-w-md p-8 text-center">
        <h1 className="font-display text-2xl font-semibold tracking-tight">Join workspace</h1>
        <p className="mt-2 text-sm text-ink-400">
          You have been invited to <span className="font-medium text-ink-100">{ws?.name ?? "a workspace"}</span> as{" "}
          <span className="font-medium text-ink-100">{ROLE_LABELS[invite.role as MemberRole]}</span>.
        </p>

        <form action={acceptInviteAction} className="mt-6">
          <input type="hidden" name="token" value={params.token} />
          <button type="submit" className="btn-primary w-full">
            Accept invite
          </button>
        </form>
        <p className="mt-3 text-xs text-ink-500">
          The invite is single-use and becomes invalid after acceptance.
        </p>
      </div>
    </AppShell>
  );
}
