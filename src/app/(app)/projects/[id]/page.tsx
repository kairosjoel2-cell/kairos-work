import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceRole } from "@/lib/access";
import { AppShell } from "@/components/app-shell";
import {
  ErrorState,
  PriorityBadge,
  Progress,
  ProjectStatusBadge,
  TaskStatusBadge,
  formatDate,
} from "@/components/ui";
import { createTaskAction, updateTaskStatusAction, deleteTaskAction } from "@/app/actions/data";
import { ActionForm } from "@/components/action-form";
import { TASK_STATUS_LABELS, TASK_PRIORITY_LABELS, ROLE_LABELS } from "@/lib/types";

export const metadata: Metadata = { title: "Project" };
export const dynamic = "force-dynamic";

interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  priority: "low" | "medium" | "high" | "urgent";
  status: "todo" | "in_progress" | "review" | "done";
  due_date: string | null;
  assignee_id: string | null;
  profiles: { full_name: string } | { full_name: string }[] | null;
}

interface MemberRow {
  user_id: string;
  role: "owner" | "admin" | "member" | "viewer";
  profiles: { full_name: string } | { full_name: string }[] | null;
}

export default async function ProjectDetailPage({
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
    .select("id, workspace_id, name, description, status, deadline, created_at")
    .eq("id", params.id)
    .maybeSingle();

  if (!project) notFound();

  const access = await getWorkspaceRole(project.workspace_id);
  if (!access) {
    return (
      <AppShell title="Project">
        <ErrorState
          title="No access"
          description="You are not a member of the workspace this project belongs to."
        />
      </AppShell>
    );
  }

  const canWrite = ["owner", "admin", "member"].includes(access.role);
  const canManage = ["owner", "admin"].includes(access.role);

  const { data: taskData } = await supabase
    .from("tasks")
    .select("id, title, description, priority, status, due_date, assignee_id, profiles(full_name)")
    .eq("project_id", project.id)
    .order("created_at", { ascending: false });

  const tasks = (taskData ?? []) as TaskRow[];

  const { data: memberData } = await supabase
    .from("workspace_members")
    .select("user_id, role, profiles(full_name)")
    .eq("workspace_id", project.workspace_id);

  const members = (memberData ?? []) as MemberRow[];

  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "done").length;
  const progress = total ? Math.round((done / total) * 100) : 0;

  const statusOptions = Object.entries(TASK_STATUS_LABELS).map(([value, label]) => ({ value, label }));
  const priorityOptions = Object.entries(TASK_PRIORITY_LABELS).map(([value, label]) => ({ value, label }));
  const assigneeOptions = [
    { value: "", label: "Unassigned" },
    ...members.map((m) => {
      const name = Array.isArray(m.profiles) ? m.profiles[0]?.full_name : m.profiles?.full_name;
      return { value: m.user_id, label: name || "Member" };
    }),
  ];

  return (
    <AppShell title={project.name}>
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-500">
        <Link href="/projects" className="hover:text-ink-300">Projects</Link>
        <span className="mx-2">/</span>
        <span className="text-ink-300">{project.name}</span>
      </nav>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              {project.name}
            </h1>
            <ProjectStatusBadge status={project.status} />
          </div>
          {project.description ? (
            <p className="mt-2 max-w-2xl text-sm text-ink-400">{project.description}</p>
          ) : null}
          <p className="mt-2 text-xs text-ink-500">
            {project.deadline ? `Deadline ${formatDate(project.deadline)}` : "No deadline set"}
            {" · "}
            {done}/{total} tasks completed
          </p>
        </div>

        {canManage ? (
          <div className="flex shrink-0 items-center gap-2">
            <Link href={`/projects/${project.id}/edit`} className="btn-ghost">
              Edit project
            </Link>
          </div>
        ) : null}
      </div>

      <div className="panel mb-8 p-5">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-medium text-ink-300">Progress</span>
          <span className="font-semibold text-ink-100">{progress}%</span>
        </div>
        <Progress value={progress} />
      </div>

      {canWrite ? (
        <section aria-label="Add task" className="panel mb-8 p-6">
          <h3 className="mb-4 font-display text-base font-semibold">Add a task</h3>
          <ActionForm
            action={createTaskAction}
            hidden={{ projectId: project.id }}
            fields={[
              { name: "title", label: "Task title", type: "text", required: true, placeholder: "Draft the launch checklist" },
              { name: "description", label: "Details", type: "textarea", rows: 3, placeholder: "Optional context" },
              {
                name: "priority",
                label: "Priority",
                type: "select",
                options: priorityOptions,
                defaultValue: "medium",
              },
              {
                name: "status",
                label: "Status",
                type: "select",
                options: statusOptions,
                defaultValue: "todo",
              },
              { name: "dueDate", label: "Due date", type: "date" },
              {
                name: "assigneeId",
                label: "Assignee",
                type: "select",
                options: assigneeOptions,
              },
            ]}
            submitLabel="Add task"
            pendingLabel="Adding…"
            resetOnSuccess
          />
        </section>
      ) : (
        <p className="panel mb-8 px-6 py-4 text-sm text-ink-500">
          You have view-only access to this project ({ROLE_LABELS[access.role]} role).
        </p>
      )}

      <section aria-label="Task list">
        <h3 className="mb-4 font-display text-base font-semibold">Tasks</h3>
        {tasks.length ? (
          <ul className="space-y-3">
            {tasks.map((t) => {
              const assigneeName = Array.isArray(t.profiles)
                ? t.profiles[0]?.full_name
                : t.profiles?.full_name;
              const isAssignee = t.assignee_id === user.id;
              return (
                <li key={t.id} className="panel panel-hover p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={`font-medium ${t.status === "done" ? "text-ink-500 line-through" : "text-ink-100"}`}>
                          {t.title}
                        </p>
                        <PriorityBadge priority={t.priority} />
                        <TaskStatusBadge status={t.status} />
                      </div>
                      {t.description ? (
                        <p className="mt-1.5 text-sm text-ink-400">{t.description}</p>
                      ) : null}
                      <p className="mt-2 text-xs text-ink-500">
                        {assigneeName ? `Assigned to ${assigneeName}` : "Unassigned"}
                        {t.due_date ? ` · due ${formatDate(t.due_date)}` : ""}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <form action={updateTaskStatusAction}>
                        <input type="hidden" name="taskId" value={t.id} />
                        <label className="sr-only" htmlFor={`status-${t.id}`}>Task status</label>
                        <select
                          id={`status-${t.id}`}
                          name="status"
                          defaultValue={t.status}
                          className="input !w-auto !py-1.5 text-xs"
                        >
                          {statusOptions.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                        <button type="submit" className="btn-ghost ml-2 !px-2.5 !py-1.5 text-xs">
                          Update
                        </button>
                      </form>

                      {canManage ? (
                        <form action={deleteTaskAction}>
                          <input type="hidden" name="taskId" value={t.id} />
                          <button type="submit" className="btn-danger !px-2.5 !py-1.5 text-xs">
                            Delete
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="panel px-6 py-10 text-center text-sm text-ink-500">
            No tasks yet. {canWrite ? "Add the first one above." : ""}
          </div>
        )}
      </section>
    </AppShell>
  );
}
