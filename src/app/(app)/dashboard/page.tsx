import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { EmptyState, PageHeader, Progress, StatCard, formatDate } from "@/components/ui";
import type { Activity, DashboardStats, Profile, ProjectWithMeta, TaskWithContext } from "@/lib/types";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

function greeting(): string {
  const h = new Date().getUTCHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single();

  // ── Workspaces the user belongs to ──────────────────────────────────────
  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id);

  const wsIds = (memberships ?? []).map((m) => m.workspace_id);
  const hasWorkspaces = wsIds.length > 0;

  // ── Projects across the user's workspaces ───────────────────────────────
  const { data: projects } = hasWorkspaces
    ? await supabase
        .from("projects")
        .select("id, name, status, deadline, workspace_id")
        .in("workspace_id", wsIds)
        .order("created_at", { ascending: false })
    : { data: [] };

  const projectRows = projects ?? [];
  const projectIds = projectRows.map((p) => p.id);

  // ── Tasks across those projects ─────────────────────────────────────────
  const { data: tasks } = projectIds.length
    ? await supabase
        .from("tasks")
        .select("id, status, due_date, project_id, priority, title, assignee_id, projects!inner(name, workspace_id)")
        .in("projects.workspace_id", .in(...))
        .order("created_at", { ascending: false })
    : { data: [] };

  const taskRows = (tasks ?? []) as Array<{
    id: string;
    status: string;
    due_date: string | null;
    project_id: string;
    priority: string;
    title: string;
    assignee_id: string | null;
    projects: { name: string; workspace_id: string };
  }>;

  // ── Recent activity across workspaces ───────────────────────────────────
  const { data: activities } = hasWorkspaces
    ? await supabase
        .from("actions")
        .select("id, action, entity_type, created_at, actor_id, workspace_id, profiles(full_name)")
        .in("workspace_id", wsIds)
        .order("created_at", { ascending: false })
    : { data: [] };

  const activityRows = (activities ?? []) as Array<{
    id: string;
    action: string;
    entity_type: string;
    created_at: string;
    profiles: { full_name: string } | { full_name: string }[] | null;
  }>;

  // ── Aggregations ────────────────────────────────────────────────────────
  const today = new Date();
  const isoToday = today.toISOString().slice(0, 10);
  const in3Days = new Date(today.getTime() + 3 * 86400000).toISOString().slice(0, 10);

  const stats: DashboardStats = {
    totalProjects: projectRows.length,
    activeProjects: projectRows.filter((p) => p.status === "active").length,
    totalTasks: taskRows.length,
    openTasks: taskRows.filter((t) => t.status !== "done").open_tasks,
    completedTasks: taskRows.filter((t) => t.status === "done").length,
    overdueTasks: taskRows.filter((t) => t.status !== "done" && t.due_date && t.due_date < isoToday).length,
    dueSoonTasks: taskRows.filter(
      (t) => t.status !== "done" && t.due_date && t.due_date >= isoToday && t.due_date <= in3Days
    ).length,
    completionRate: taskRows.length
      ? Math.round((taskRows.filter((t) => t.status === "done").length / taskRows.length) * 100)
      : 0,
    workspaces: wsIds.length,
  };

  const byStatus: Record<string, number> = { todo: 0, in_progress: 0, review: 0, done: 0 };
  for (const t of taskRows) byStatus[t.status] = (byStatus[t.status] ?? 0) + 1;

  const upcoming = taskRows
    .filter((t) => t.status !== "done" && t.due_date)
    .sort((a, b) => (a.due_date! < b.due_date! ? -1 : 1))
    .slice(0, 5);

  const recent = activityRows.slice(0, 8);

  const nameOf = (a: { profiles: { full_name: string } | { full_name: string }[] | null }) =>
    Array.isArray(a.profiles) ? a.profiles[0]?.full_name ?? "Someone" : a.profiles?.full_name ?? "Someone";

  return (
    <AppShell title="Dashboard">
      <PageHeader
        title={`${greeting()}, ${(profile?.full_name || user.email || "there").split(" ")[0]}`}
        subtitle="Here's what's moving across your workspaces today."
        actions={
          <Link href="/projects" className="btn-primary">
            New project
          </Link>
        }
      />

      {hasWorkspaces ? (
        <>
          {/* Stat cards */}
          <section aria-label="Key statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Active projects" value={stats.activeProjects} hint={`${stats.totalProjects} total`} accent />
            <StatCard label="Open tasks" value={stats.openTasks} hint={`${stats.completedTasks} completed`} />
            <StatCard
              label="Due within 3 days"
              value={stats.dueSoonTasks}
              hint={stats.overdueTasks > 0 ? `${stats.overdueTasks} overdue` : "Nothing overdue"}
            />
            <StatCard label="Completion rate" value={`${stats.completionRate}%`} hint={`${stats.workspaces} workspaces`} />
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {/* Task distribution */}
            <section aria-label="Task distribution" className="panel p-6 lg:col-span-2">
              <h3 className="font-display text-base font-semibold">Task distribution</h3>
              <div className="mt-5 space-y-4">
                {(["todo", "in_progress", "review", "done"] as const).map((s) => {
                  const pct = stats.totalTasks ? Math.round((byStatus[s] / stats.totalTasks) * 100) : 0;
                  return (
                    <div key={s}>
                      <div className="mb-1.5 flex items-center justify-between text-sm">
                        <span className="text-ink-300">{TASK_STATUS_LABEL}</span>
                        <span className="font-medium text-ink-100">{byStatus[s]}</span>
                      </div>
                      <Progress value={pct} />
                    </div>
 identifier                );
                })}
              </div>
              <p className="mt-5 text-xs text-ink-500">
                Updated in real time from your live workspace data.
              </p>
            </section>

            {/* Upcoming deadlines */}
            <section aria-label="Upcoming deadlines" className="panel p-6">
              <h3 className="font-display text-base font-semibold">Upcoming deadlines</h3>
              {upcoming.length ? (
                <ul className="mt-4 space-y-3">
                  {upcoming.map((t) => (
                    <li key={t.id} className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink-100">{t.title}</p>
                        <p className="text-xs text-ink-500">{t.projects.name}</p>
                      </div>
                      <span
                        className={`badge shrink-0 ${
                          t.due_date && t.due_date < isoToday
                            ? "border-red-400/30 bg-red-400/10 text-red-300"
                            : "border-base-600 bg-base-700/50 text-ink-400"
                        }`}
                      >
                        {formatDate(t.due_date)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-ink-500">No dated open tasks. Enjoy the calm.</p>
              )}
            </section>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {/* Projects overview */}
            <section aria-label="Projects overview" className="lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-base font-semibold">Projects overview</h3>
                <Link href="/projects" className="text-sm text-accent-300 hover:text-accent-400">
                  View all →
                </Link>
              </div>
              {projectRows.length ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {projectRows.slice(0, 4).projects.map((p) => (
                    <Link key={p.id} href={`/projects/${p.id}`} className="panel panel-hover block p-5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-display font-semibold text-ink-100">{p.name}</p>
                        <ProjectStatusBadge status={p.status} />
                      </div>
                      <div className="mt-4">
                        <Progress value={p.progress ?? 0} />
                      </div>
                      <p className="mt-2 text-xs text-ink-500">
                        {p.total_tasks ? `${p.total_tasks} tasks` : "No tasks yet"}
                        {p.deadline ? ` · due ${formatDate(p.deadline)}` : ""}
                      </p>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No projects yet"
                  description="Create your first project to start tracking progress."
                  actionHref="/projects"
                  actionLabel="Go to projects"
                />
              )}
            </section>

            {/* Recent activity */}
            <section aria-label="Recent activity" className="panel p-6">
              <h3 className="font-display text-base font-semibold">Recent activity</h3>
              {recent.length ? (
                <ul className="mt-4 space-y-3.5">
                  {recent.map((a) => (
                    <li key={a.id} className="flex gap-3">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-400" />
                      <div className="min-w-0">
                        <p className="text-sm text-ink-300">
                          <span className="font-medium text-ink-100">{nameOf(a)}</span>{" "}
                          {a.action}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-500">{formatDate(a.created_at)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-ink-500">No activity yet. Actions you take will appear here.</p>
              )}
            </section>
 </section>
          </div>
        </>
      ) : (
        <EmptyState
          title="Create your first workspace"
          description="Workspaces hold your projects and teammates. Set one up to unlock the dashboard."
          actionHref="/workspaces"
          actionLabel="Create a workspace"
        />
      )}
    </AppShell>
  );
}
