import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceRole } from "@/lib/access";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/ui";
import { EditProjectForm } from "./edit-project-form";
import { deleteProjectAction } from "@/app/actions/data";

export const metadata: Metadata = { title: "Edit project" };
export const dynamic = "force-dynamic";

export default async function EditProjectPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: project } = await supabase
    .from("projects")
    .select("id, workspace_id, name, description, status, deadline")
    .eq("id", params.id)
    .maybeSingle();

  if (!project) notFound();

  const access = await getWorkspaceRole(project.workspace_id);
  const canWrite = access ? ["owner", "admin", "member"].includes(access.role) : false;
  const canManage = access ? ["owner", "admin"].includes(access.role) : false;

  if (!canWrite) {
    return (
      <AppShell title="Edit project">
        <PageHeader title="Edit project" />
        <div className="panel p-8 text-center text-sm text-ink-400">
          You do not have permission to edit this project.
          <div className="mt-4">
            <Link href={`/projects/${project.id}`} className="btn-ghost">Back to project</Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Edit project">
      <PageHeader title="Edit project" subtitle={`Update details for “${project.name}”.`} />

      <div className="panel max-w-2xl p-6 sm:p-8">
        <EditProjectForm
          project={{
            id: project.id,
            workspace_id: project.workspace_id,
            name: project.name,
            description: project.description ?? "",
            status: project.status,
            deadline: project.deadline ?? "",
          }}
        />
      </div>

      {canManage ? (
        <div className="panel mt-6 max-w-2xl border-red-500/20 p-6 sm:p-8">
          <h3 className="font-display text-base font-semibold text-red-300">Danger zone</h3>
          <p className="mt-1.5 text-sm text-ink-400">
            Deleting a project permanently removes it and all of its tasks. This cannot be undone.
          </p>
          <form action={deleteProjectAction} className="mt-4">
            <input type="hidden" name="projectId" value={project.id} />
            <input type="hidden" name="workspaceId" value={project.workspace_id} />
            <button type="submit" className="btn-danger">
              Delete project
            </button>
          </form>
        </div>
      ) : null}
    </AppShell>
  );
}
