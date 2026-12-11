import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { EmptyState, PageHeader, PriorityBadge, TaskStatusBadge, formatDate } from "@/components/ui";
import { createTaskAction, updateTaskStatusAction, updateTaskPriorityAction, deleteTaskAction } from "@/app/actions/data";
import { ActionForm } from "@/components/action-form";
import { TASK_STATUS_LABELS, TASK_PRIORITY_LABELS } from "@/lib/types";

export const metadata: Metadata = { title: "Tasks" };
export const dynamic = "force-dynamic";

interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  priority: "low" | "medium" | "high" | "urgent";
  status: "todo" | "in_progress" | "review" | "done";
  due_date: string | null;
  assignee_id: string | null;
  project_id: string;
  projects: { id: string; name: string; workspace_id: string } | { id: string; name: string; workspace_id: string }[] | null;
}

export default async function TasksPage({
  searchParams,
}: {
  searchParams?: { status?: string; priority?: string; q?: string; highlight?: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const statusFilter = searchParams?.status ?? "";
  const priorityFilter = searchParams?.priority ?? "";
  const query = (searchParams?.q ?? "").trim();
  const highlight = searchParams?.highlight ?? "";

  // Projects visible to the user (via workspace membership).
  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("workspace_id, role")
    .eq("user_id", user.id);

  const wsIds = (memberships ?? []).map((m) => m.workspace_id);
  const writableRoles = new Set(["owner", "admin", "member"]);
  const writableWsIds = (memberships ?? []).filter((m) => writableRoles.has(m.role)).map((m) => m.workspace_id);

  const { data: projectData } = wsIds.length
    ? await supabase
        .from("projects")
        .select("id, name, workspace_id")
        .in("workspace_id", wsIds)
        .order("name")
    : { data: [] };

  const projects = (projectData ?? []) as { id: string; name: string; workspace_id: string }[];
  const projectIds = projects.map((p) => p.id);
  const writableProjectIds = projects.filter((p) => writableWsIds.includes(p.workspace_id)).map((p) => p.id);

  // Build the task query with filters applied server-side.
  let dbQuery = supabase
    .from("tasks")
    .select("id, title, description, priority, status, due_date, assignee_id, project_id, projects(id, name, workspace_id)")
    .in("project_id", projectIds.length ? projectIds : ["00000000-0000-0000-0000-000000000000"])
    .order("created_at", { ascending: false })
    .limit(200);

  if (statusFilter) dbQuery = dbQuery.eq("status", statusFilter);
  if (priorityFilter) dbQuery = dbQuery.eq("priority", priorityFilter);
  if (query) dbQuery = dbQuery.ilike("title", `%${query}%`);

  const { data: taskData } = await dbQuery;
  const tasks = (taskData ?? []) as TaskRow[];

  const statusOptions = Object.entries(TASK_STATUS_LABELS).map(([value, label]) => ({ value, label }));
  const priorityOptions = Object.entries(TASK_PRIORITY_LABELS).map(([value, label]) => ({ value, label }));

  return (
    <AppShell title="Tasks">
      <PageHeader
        title="Tasks"
        subtitle="Everything assigned across your projects — filter, search and act."
      />

      {/* Filter bar */}
      <form method="get" className="panel mb-8 grid gap-3 p-4 sm:grid-cols-[1fr_180px_180px_auto] sm:items-end">
        <div>
          <label htmlFor="q" className="label">Search</label>
          <input id="q" name="q" type="search" defaultValue={query} placeholder="Search task titles…" className="input" />
        </div>
        <div>
          <label htmlFor="status" className="label">Status</label>
          <select id="status" name="status" defaultValue={statusFilter} className="input">
            <option value="">All statuses</option>
            {statusOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="priority" className="label">Priority</label>
          <select id="priority" name="priority" defaultValue={priorityFilter} className="input">
            <option value="">All priorities</option>
            {priorityOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex-1">Apply</button>
          <Link href="/tasks" className="btn-ghost">Reset</Link>
        </div>
      </form>

      {highlight ? (
        <p className="mb-6 rounded-xl border border-accent-500/30 bg-accent-500/10 px-4 py-3 text-sm text-accent-200">
          Jumped from a notification. The task is highlighted below.
        </p>
      ) : null}

      {/* Create task */}
      {writableProjectIds.length ? (
        <section aria-label="Quick add task" className="panel mb-8 p-6">
          <h3 className="mb-4 font-display text-base font-semibold">Quick add task</h3>
          <ActionForm
            action={createTaskAction}
            fields={[
              { name: "projectId", label: "Project", type: "select", required: true, options: projects.filter((p) => writableProjectIds.includes(p.id)).map((p) => ({ value: p.id, label: p.name })) },
              { name: "title", label: "Task title", type: "text", required: true, placeholder: "What needs doing?" },
              { name: "priority", label: "Priority", type: "select", options: priorityOptions, defaultValue: "medium" },
              { name: "dueDate", label: "Due date", type: "date" },
            ]}
            submitLabel="Add task"
            pendingLabel="Adding…"
            resetOnSuccess
          />
        </section>
      ) : null}

      {/* Task list */}
      {tasks.length ? (
        <ul className="space-y-3">
          {tasks.map((t) => {
            const p = Array.isArray(t.projects) ? t.projects[0] : t.projects;
            const isHighlighted = t.id === highlight;
            const isAssignee = t.assignee_id === user.id;
            return (
              <li
                key={t.id}
                className={`panel p-5 ${isHighlighted ? "border-accent-400/60 shadow-[0_0_24px_rgba(59,118,246,0.25)]" : ""}`}
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={`font-medium ${t.status === "done" ? "text-ink-500 line-through" : "text-ink-100"}`}>
                        {t.title}
                      </p>
                      <PriorityBadge priority={t.priority} />
                      <TaskStatusBadge status={t.status} />
                    </div>
                    {t.description ? (
                      <p className="mt-1.5 line-clamp-2 text-sm text-ink-400">{t.description}</p>
                    ) : null}
                    <p className="mt-2 text-xs text-ink-500">
                      {p ? (
                        <Link href={`/projects/${p.id}`} className="text-accent-300/80 hover:text-accent-300">
                          {p.name}
                        </Link>
                      ) : (
                        "Project"
                      )}
                      {t.due_date ? ` · due ${formatDate(t.due_date)}` : ""}
                      {t.due_date && t.status !== "done" && t.due_date < new Date().toISOString().slice(0, 10)
                        ? " · overdue"
                        : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isAssignee || writableProjectIds.includes(t.project_id) ? (
                      <>
                        <form action={updateTaskStatusAction} className="flex items-center gap-2">
                          <input type="hidden" name="taskId" value={t.id} />
                          <label className="sr-only" htmlFor={`ts-${t.id}`}>Status</label>
                          <select id={`ts-${t.id}`} name="status" defaultValue={t.status} className="input !w-auto !py-1.5 text-xs">
                            {statusOptions.map((o) => (
                              <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                          </select>
                          <button type="submit" className="btn-ghost !px-2.5 !py-1.5 text-xs">Set</button>
                        </form>

                        <form action={updateTaskPriorityAction} className="flex items-center gap-2">
                          <input type="hidden" name="taskId" value={t.id} />
                          <label className="sr-only" htmlFor={`tp-${t.id}`}>Priority</label>
                          <select id={`tp-${t.id}`} name="priority" defaultValue={t.priority} className="input !w-auto !py-1.5 text-xs">
                            {priorityOptions.map((o) => (
                              <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                          </select>
                          <button type="submit" className="btn-ghost !px-2.5 !py-1.5 text-xs">Set</button>
                        </form>

                        {writableProjectIds.includes(t.project_id) ? (
                          <form action={deleteTaskAction}>
                            <input type="hidden" name="taskId" value={t.id} />
                            <button type="submit" className="btn-danger !px-2.5 !py-1.5 text-xs">Delete</button>
                          </form>
                        ) : null}
                      </>
                    ) : (
                      <span className="text-xs text-ink-500">View only</span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          title={query || statusFilter || priorityFilter ? "No tasks match your filters" : "No tasks yet"}
          description={
            query || statusFilter || priorityFilter
              ? "Try clearing the search or choosing different filters."
              : writableProjectIds.length
                ? "Add your first task with the quick-add form above."
                : "Tasks appear here once you have projects with member access."
          }
        />
      )}
    </AppShell>
  );
}
