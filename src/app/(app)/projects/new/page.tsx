import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/ui";
import { CreateProjectForm } from "./create-project-form";
import type { MemberRole } from "@/lib/types";

export const metadata: Metadata = { title: "New project" };
export const dynamic = "force-dynamic";

export default async function NewProjectPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("workspace_id, role, workspaces(name)")
    .eq("user_id", user.id);

  const writable = ((memberships ?? []) as unknown as Array<{
    workspace_id: string;
    role: MemberRole;
    workspaces: { name: string } | { name: string }[] | null;
  }>).filter((m) => ["owner", "admin", "member"].includes(m.role));

  if (!writable.length) {
    return (
      <AppShell title="New project">
        <PageHeader title="New project" />
        <div className="panel p-8 text-center text-sm text-ink-400">
          You need member (or higher) access in a workspace to create projects.
          <div className="mt-4">
            <Link href="/workspaces" className="btn-primary">Go to workspaces</Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const options = writable.map((m) => {
    const ws = Array.isArray(m.workspaces) ? m.workspaces[0]?.name : m.workspaces?.name;
    return { value: m.workspace_id, label: ws || "Workspace" };
  });

  return (
    <AppShell title="New project">
      <PageHeader
        title="New project"
        subtitle="Projects live inside a workspace and hold their own task list."
      />

      <div className="panel max-w-2xl p-6 sm:p-8">
        <CreateProjectForm workspaceOptions={options} />
      </div>
    </AppShell>
  );
}
