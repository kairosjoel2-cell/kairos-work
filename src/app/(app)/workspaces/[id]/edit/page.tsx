import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceRole } from "@/lib/access";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/ui";
import { EditWorkspaceForm } from "./edit-workspace-form";

export const metadata: Metadata = { title: "Edit workspace" };
export const dynamic = "force-dynamic";

export default async function EditWorkspacePage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: ws } = await supabase
    .from("workspaces")
    .select("id, name, description")
    .eq("id", params.id)
    .maybeSingle();

  if (!ws) notFound();

  const access = await getWorkspaceRole(ws.id);
  const canManage = access ? ["owner", "admin"].includes(access.role) : false;

  if (!canManage) {
    return (
      <AppShell title="Edit workspace">
        <PageHeader title="Edit workspace" />
        <div className="panel p-8 text-center text-sm text-ink-400">
          Only workspace owners and admins can edit settings.
          <div className="mt-4">
            <Link href={`/workspaces/${ws.id}`} className="btn-ghost">Back to workspace</Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Edit workspace">
      <PageHeader
        title="Edit workspace"
        subtitle="Update the name and description your teammates see."
      />

      <div className="panel max-w-2xl p-6 sm:p-8">
        <EditWorkspaceForm
          workspace={{ id: ws.id, name: ws.name, description: ws.description ?? "" }}
        />
      </div>
    </AppShell>
  );
}
