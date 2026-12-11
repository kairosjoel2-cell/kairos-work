import Link from "next/link";
import {
  FolderKanban,
  CheckCircle2,
  ListTodo,
  Users,
  ArrowRight,
  Plus,
  Flame,
} from "lucide-react";
import { requireSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/states";
import { StatusBadge, DeadlineBadge } from "@/components/badges";
import { ProgressRing } from "@/components/progress-ring";
import { relativeTime, percent, deadlineLabel, daysUntil } from "@/lib/utils";
import { TASK_STATUS_LABELS, type Task, type Project, type Workspace } from "@/lib/types";

export const dynamic = "force-dynamic";

interface ActivityRow {
  id: string;
  action: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
  user?: { full_name: string | null; email: string } | null;
}

export default async function DashboardPage() {
  const { user, profile } = await requireSession();
  const supabase = await createClient();

  // 1) Workspaces the user belongs to
  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .eq("status", "active");

  const wsIds = (memberships ?? []).map((m) => m.workspace_id as string);

  // 2) Projects in those workspaces
  const { data: projects } = wsIds.length
    ? await supabase
        .from("projects")
        .select("*")
        .in("workspace_id", wsIds)
        .order("updated_at", { ascending: false })
        .limit(6)
    : { data: [] as Project[] };

  const projectIds = (projects ?? []).map((p) => p.id as string);

  // 3) Everything else in parallel
  const [workspacesRes, tasksRes, memberCountRes, activitiesRes] = await Promise.all([
    wsIds.length
      ? supabase.from("workspaces").select("id, name").in("id", wsIds)
      : Promise.resolve({ data: [] as Workspace[] }),
    projectIds.length
      ? supabase.from("tasks").select("*").in("project_id", projectIds)
      : Promise.resolve({ data: [] as Task[] }),
    wsIds.length
      ? supabase
          .from("workspace_members")
          .select("user_id", { count: "exact", head: true })
          .in("workspace_id", wsIds)
          .eq("status", "active")
      : Promise.resolve({ count: 1 }),
    supabase
      .from("activities")
      .select("id, action, metadata, created_at, user:profiles!activities_user_id_fkey(full_name, email)")
      .or(
        wsIds.length
          ? `user_id.eq.${user.id},workspace_id.in.(${wsIds.join(",")})`
          : `user_id.eq.${user.id}`
      )
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const workspaceCount = (workspacesRes.data ?? []).length;
  const tasks = (tasksRes.data ?? []) as Task[];
  const activities = ((activitiesRes.data ?? []) as ActivityRow[]).map((a) => ({
    ...a,
    user: Array.isArray(a.user) ? a.user[0] : a.user,
  }));

  const doneCount = tasks.filter((t) => t.status === "done").length;
  const inProgressCount = tasks.filter((t) => t.status === "in_progress").length;
  const overdueCount = tasks.filter(
    (t) => t.status !== "done" && t.due_date && (daysUntil(t.due_date) ?? 1) < 0
  ).length;
  const completionRate = percent(doneCount, tasks.length);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const stats = [
    { label: "Projects", value: String((projects ?? []).length), hint: `${workspaceCount} workspace${workspaceCount === 1 ? "" : "s"}` },
    { label: "Tasks done", value: String(doneCount), hint: `${completionRate}% completion rate` },
    { label: "In progress", value: String(inProgressCount), hint: overdueCount > 0 ? `${overdueCount} overdue` : "nothing overdue" },
    { label: "Team members", value: String(memberCountRes.count ?? 0), hint: "across your workspaces" },
  ];

  // Weekly completion analytics (last 7 days)
  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  });
  const weekData = weekDays.map((d) => {
    const key = d.toISOString().slice(0, 10);
    const done = tasks.filter(
      (t) => t.completed_at && t.completed_at.slice(0, 10) === key
    ).length;
    return { label: d.toLocaleDateString("en-US", { weekday: "short" })[0], count: done };
  });
  const weekMax = Math.max(1, ...weekData.map((d) => d.count));

  const upcoming = tasks
    .filter((t) => t.status !== "done" && t.due_date)
    .sort((a, b) => (a.due_date! < b.due_date! ? -1 : 1))
    .slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <section className="animate-fade-up">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-frost-400">{greeting},</p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {profile?.full_name ?? user.email}
            </h1>
          </div>
          <div className="flex gap-2">
            <Link href="/projects?new=1" className="btn-primary">
              <Plus className="h-4 w-4" /> New project
            </Link>
            <Link href="/tasks" className="btn-secondary">
              View tasks
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-fade-up">
        {stats.map((s) => (
          <div key={s.label} className="card p-5 transition-all duration-300 hover:border-accent-500/25">
            <p className="mt-3 font-display text-3xl font-bold text-white">{s.value}</p>
            <p className="mt-1 text-xs text-frost-500">{s.hint}</p>
            <p className="mt-3 text-sm text-frost-400">{s.label}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Project overview */}
        <section className="card p-6 lg:col-span-2 animate-fade-up">
          <div className="flex items-center justify-between">
            <h2 className="section-title">Project overview</h2>
            <Link
              href="/projects"
              className="flex items-center gap-1 text-sm text-accent-300 transition-colors hover:text-accent-200"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {(projects ?? []).length === 0 ? (
            <div className="mt-6">
              <EmptyState
                icon={<FolderKanban className="h-10 w-10" />}
                title="No projects yet"
                description="Create your first project to start tracking work."
                action={
                  <Link href="/projects?new=1" className="btn-primary">
                    <Plus className="h-4 w-4" /> New project
                  </Link>
                }
              />
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {(projects ?? []).map((project) => {
                const pTasks = tasks.filter((t) => t.project_id === project.id);
                const done = pTasks.filter((t) => t.status === "done").length;
                const pct = percent(done, pTasks.length);
                return (
                  <li key={project.id}>
                    <Link
                      href={`/projects/${project.id}`}
                      className="group block rounded-xl border border-white/[0.05] bg-ink-800/60 p-4 transition-all duration-200 hover:border-accent-500/30 hover:bg-ink-800"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="truncate font-medium text-frost-100 group-hover:text-white">
                          {project.name}
                        </span>
                        <StatusBadge status={project.status} />
                      </div>
                      <div className="mt-3 flex items-center gap-3">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-accent-600 to-accent-400 transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-10 text-right text-xs text-frost-400">{pct}%</span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Productivity analytics */}
        <section className="card p-6 animate-fade-up">
          <div className="flex items-center justify-between">
            <h2 className="section-title">Productivity</h2>
            <Flame className="h-4 w-4 text-accent-400" />
          </div>
          <div className="mt-5 flex items-center justify-center">
            <ProgressRing value={completionRate} label="Completion" />
          </div>
          <div className="mt-6">
            <p className="text-xs uppercase tracking-wider text-frost-500">
              Tasks completed · 7 days
            </p>
            <div className="mt-3 flex h-24 items-end gap-2">
              {weekData.map((d, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                  <div
                    className="w-full rounded-t-md bg-gradient-to-t from-accent-600/70 to-accent-400 transition-all duration-500"
                    style={{ height: `${Math.max(6, (d.count / weekMax) * 100)}%` }}
                    title={`${d.count} completed`}
                  />
                  <span className="text-[10px] text-frost-500">{d.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Upcoming deadlines */}
        <section className="card p-6 animate-fade-up">
          <h2 className="section-title">Upcoming deadlines</h2>
          {upcoming.length === 0 ? (
            <p className="mt-6 text-sm text-frost-500">No upcoming deadlines.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {upcoming.map((t) => {
                const dl = deadlineLabel(daysUntil(t.due_date));
                return (
                  <li
                    key={t.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.05] bg-ink-800/60 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm text-frost-100">{t.title}</p>
                      <p className="text-xs text-frost-500">{TASK_STATUS_LABELS[t.status]}</p>
                    </div>
                    <DeadlineBadge tone={dl.tone}>{dl.text}</DeadlineBadge>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Recent activity */}
        <section className="card p-6 lg:col-span-2 animate-fade-up">
          <h2 className="section-title">Recent activity</h2>
          {activities.length === 0 ? (
            <p className="mt-6 text-sm text-frost-500">
              No activity yet. Create a project to get started.
            </p>
          ) : (
            <ul className="mt-4 space-y-1">
              {activities.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-white/[0.03]"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-500/15 font-display text-xs font-bold text-accent-300">
                    {(a.user?.full_name ?? a.user?.email ?? "S").slice(0, 2).toUpperCase()}
                  </span>
                  <p className="min-w-0 flex-1 truncate text-sm text-frost-200">
                    <span className="font-medium text-frost-100">
                      {a.user?.full_name ?? a.user?.email ?? "System"}
                    </span>{" "}
                    {a.action.replace(/_/g, " ")}
                    {a.metadata?.name ? ` · ${String(a.metadata.name)}` : ""}
                  </p>
                  <span className="shrink-0 text-xs text-frost-500">
                    {relativeTime(a.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}