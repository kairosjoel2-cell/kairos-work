import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { EmptyState, PageHeader, RoleBadge } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { createWorkspaceAction } from "@/app/actions/data";

export const metadata: Metadata = { title: "Workspaces" };
export const dynamic = "force-dynamic";

interface WsRow {
  workspace_id: string;
  role: "owner" | "admin" | "member" | "viewer";
  workspaces:
    | { id: string; name: string; description: string | null }
    | { id: string; name: string; description: string | null }[]
    | null;
}

export default async function WorkspacesPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membershipData } = await supabase
    .from("workspace_members")
    .select("workspace_id, role, workspaces(id, name, description)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true, referencedTable: "workspaces" });

  const memberships = (membershipData ?? []) as WsRow[];

  // Project counts per workspace.
  const wsIds = memberships.map((m) => m.workspace_id);
  const { data: projectData } = wsIds.length
    ? await supabase.from("projects").select("id, workspace_id").in("workspace_id", wsIds)
    : { data: [] };

  const projectCounts = new Map<string, number>();
  for (const p of (projectData ?? []) as { workspace_id: string }[]) {
    projectCounts.set(p.workspace_id, (projectCounts.get(p.workspace_id) ?? 0) + 1);
  }

  return (
    <AppShell title="Workspaces">
      <PageHeader
        title="Workspaces"
        subtitle="Team containers for projects. Roles decide who can do what."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <section aria-label="Your workspaces" className="lg:col-span-2">
          {memberships.length ? (
            <ul className="space-y-4">
              {memberships.map((m) => {
                const ws = Array.isArray(m.workspaces) ? m.workspaces[0] : m.workspaces;
                if (!ws) return null;
                return (
                  <li key={ws.id}>
                    <Link
                      href={`/workspaces/${ws.id}`}
                      className="panel panel-hover group flex items-center justify-between gap-4 p-5"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-display font-semibold text-ink-100 group-hover:text-white">
                          {ws.name}
                        </p>
                        <p className="mt-0.5 truncate text-sm text-ink-400">
                          {ws.description || "No description"}
                        </p>
                        <p className="mt-1.5 text-xs text-ink-500">
                          {projectCounts.get(ws.id) ?? 0} project{(projectCounts.get(ws.id) ?? 0) === 1 ? "" : "s"}
                        </p>
                      </div>
                      <RoleBadge role={m.role} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              title="No workspaces yet"
              description="Create your first workspace on the right, or accept an invite link from a teammate."
            />
          )}
        </section>

        <section aria-label="Create workspace" className="panel h-fit p-6">
          <h3 className="mb-4 font-display text-base font-semibold">Create a workspace</h3>
          <ActionForm
            action={createWorkspaceAction}
            fields={[
              { name: "name", label: "Workspace name", type: "text", required: true, placeholder: "Acme Studio" },
              { name: "description", label: "Description", type: "textarea", rows: 3, placeholder: "What is this team about?" },
            ]}
            submitLabel="Create workspace"
            pendingLabel="Creating…"
            resetOnSuccess
          />
        </section>
      </div>
    </AppShell>
  );
}
