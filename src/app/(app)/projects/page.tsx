import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { EmptyState, PageHeader, ProjectStatusBadge, Progress, formatDate } from "@/components/ui";

export const metadata: Metadata = { title: "Projects" };
export const dynamic = "force-dynamic";

interface ProjectRow {
  id: string;
  name: string;
  description: string | null;
  status: "planning" | "active" | "on_hold" | "completed" | "archived";
  deadline: string | null;
  workspace_id: string;
  workspaces: { name: string } | { name: string }[] | null;
}

export default async function ProjectsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Workspaces where the user can create projects (member or above).
  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("workspace_id, role")
    .eq("user_id", user.id);

  const writable = (memberships ?? []).filter((m) =>
    ["owner", "admin", "member"].includes(m.role)
  );
  const allWsIds = (memberships ?? []).map((m) => m.workspace_id);

  // Fetch projects across all user's workspaces.
  const { data: projectData } = allWsIds.length
    ? await supabase
        .from("projects")
        .select("id, name, description, status, deadline, workspace_id, workspaces(name)")
        .in("workspace_id", allWsIds)
        .order("created_at", { ascending: false })
    : { data: [] };

  const projectRows = (projectData ?? []) as ProjectRow[];

  // Aggregate task counts and completion per project.
  const { data: taskData } = projectRows.length
    ? await supabase
        .from("tasks")
        .select("project_id, status")
        .in("project_id", projectRows.map((p) => p.id))
    : { data: [] };

  const taskAgg = new Map<string, { total: number; done: number }>();
  for (const t of (taskData ?? []) as { project_id: string; status: string }[]) {
    const e = taskAgg.get(t.project_id) ?? { total: 0, done: 0 };
    e.total += 1;
    if (t.status === "done") e.done += 1;
    taskAgg.set(t.project_id, e);
  }

  // Per-workspace task totals for quick open-counts.
  const { data: wsList } = await supabase
    .from("workspaces")
    .select("id, name")
    .in("id", allWsIds);

  const wsName = (id: string) =>
    (wsList ?? []).find((w) => w.id === id)?.name ?? "Workspace";

  return (
    <AppShell title="Projects">
      <PageHeader
        title="Projects"
        subtitle="Every initiative across your workspaces, with live progress."
        actions={
          writable.length > 0 ? (
            <Link href="/projects/new" className="btn-primary">
              New project
            </Link>
          ) : undefined
        }
      />

      {projectRows.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projectRows.map((p) => {
            const meta = taskAgg.get(p.id) ?? { total: 0, done: 0 };
            const progress = meta.total ? Math.round((meta.done / meta.total) * 100) : 0;
            const ws = Array.isArray(p.workspaces)
              ? p.workspaces[0]?.name ?? "Workspace"
              : p.workspaces?.name ?? "Workspace";

            return (
              <Link key={p.id} href={`/projects/${p.id}`} className="panel panel-hover group block p-5 transition-all duration-200 hover:-translate-y-0.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-display font-semibold text-ink-100 group-hover:text-white">
                      {p.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-ink-500">{ws}</p>
                  </div>
                  <ProjectStatusBadge status={p.status} />
                </div>

                {p.description ? (
                  <p className="mt-3 line-clamp-2 text-sm text-ink-400">{p.description}</p>
                ) : null}

                <div className="mt-4">
                  <Progress value={progress} />
                  <div className="mt-2 flex items-center justify-between text-xs text-ink-500">
                    <span>{meta.total ? `${meta.done}/${meta.total} tasks done` : "No tasks yet"}</span>
                    <span className={p.deadline && p.deadline < new Date().toISOString().slice(0, 10) ? "text-red-300" : ""}>
                      {p.deadline ? `due ${formatDate(p.deadline)}` : "no deadline"}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title={allWsIds.length ? "No projects yet" : "No workspace access"}
          description={
            allWsIds.length
              ? "Create your first project to start tracking work."
              : "Join or create a workspace to start projects."
          }
          actionHref={allWsIds.length ? "/projects/new" : "/workspaces"}
          actionLabel={allWsIds.length ? "New project" : "Go to workspaces"}
        />
      )}
    </AppShell>
  );
}
