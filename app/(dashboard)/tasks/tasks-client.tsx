"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, CheckSquare, Trash2 } from "lucide-react";
import { PriorityBadge, DeadlineBadge } from "@/components/badges";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/states";
import { useToast } from "@/components/toast";
import { deadlineLabel, daysUntil, initials } from "@/lib/utils";
import {
  TASK_STATUS_LABELS,
  type Task,
  type TaskStatus,
  type TaskPriority,
} from "@/lib/types";

interface ProjectLite {
  id: string;
  name: string;
  workspace_id: string;
}

export function TasksClient() {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<ProjectLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>("all");
  const [assigneeFilter, setAssigneeFilter] = useState<"any" | "assigned" | "unassigned">("any");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tRes, pRes] = await Promise.all([fetch("/api/tasks"), fetch("/api/projects")]);
      if (!tRes.ok || !pRes.ok) {
        setError("Failed to load tasks");
        return;
      }
      const tJson = await tRes.json();
      const pJson = await pRes.json();
      setTasks(tJson.tasks ?? []);
      setProjects(pJson.projects ?? []);
    } catch {
      setError("Network error while loading tasks");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (search) {
        const q = search.toLowerCase();
        const inTitle = t.title.toLowerCase().includes(q);
        const inDesc = (t.description ?? "").toLowerCase().includes(q);
        if (!inTitle && !inDesc) return false;
      }
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
      if (assigneeFilter === "assigned" && !t.assignee_id) return false;
      if (assigneeFilter === "unassigned" && t.assignee_id) return false;
      return true;
    });
  }, [tasks, search, statusFilter, priorityFilter, assigneeFilter]);

  const counts = useMemo(
    () => ({
      todo: tasks.filter((t) => t.status === "todo").length,
      in_progress: tasks.filter((t) => t.status === "in_progress").length,
      done: tasks.filter((t) => t.status === "done").length,
      overdue: tasks.filter(
        (t) => t.status !== "done" && t.due_date && (daysUntil(t.due_date) ?? 1) < 0
      ).length,
    }),
    [tasks]
  );

  async function cycleStatus(task: Task) {
    const order: TaskStatus[] = ["todo", "in_progress", "done"];
    const next = order[(order.indexOf(task.status) + 1) % order.length];
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: next } : t)));
    const res = await fetch(`/api/tasks/[id]`.replace("[id]", task.id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (!res.ok) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: task.status } : t)));
      toast("Failed to update task", "error");
    }
  }

  async function deleteTask(id: string) {
    if (!window.confirm("Delete this task?")) return;
    const prevTasks = tasks;
    setTasks((prev) => prev.filter((t) => t.id !== id));
    const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setTasks(prevTasks);
      toast("Failed to delete task", "error");
    } else {
      toast("Task deleted", "success");
    }
  }

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div className="animate-fade-up">
        <h1 className="font-display text-2xl font-bold text-white">Tasks</h1>
        <p className="muted mt-1">
          {counts.todo} to do · {counts.in_progress} in progress · {counts.done} done
          {counts.overdue > 0 ? ` · ${counts.overdue} overdue` : ""}
        </p>
      </div>

      <div className="card flex flex-col gap-3 p-4 animate-fade-up md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-frost-500" />
          <input
            className="input pl-10"
            placeholder="Search tasks…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search tasks"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            className="input w-auto min-w-32"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            {Object.entries(TASK_STATUS_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <select
            className="input w-auto min-w-32"
            value={priorityFilter}
            onChange((e) => setPriorityFilter(e.target.value as typeof priorityFilter)}
            aria-label="Filter by priority"
          >
            <option value="all">All priorities</option>
            {(["urgent", "high", "medium", "low"] as TaskPriority[]).map((p) => (
              <option key={p} value={p} className="capitalize">{p}</option>
            ))}
          </select>
          <select
            className="input w-auto min-w-32"
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value as typeof assigneeFilter)}
            aria-label="Filter by assignment"
          >
            <option value="any">Any assignment</option>
            <option value="assigned">Assigned only</option>
            option value="unassigned">Unassigned</option>
          </select>
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={load} /> : null}

      {!error && filtered.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-10 w-10" />}
          title={tasks.length === 0 ? "No tasks yet" : "No tasks match your filters"}
          description={
            tasks.length === 0
              ? "Tasks you create in projects will appear here."
              : "Try adjusting your search or filters."
          }
        />
      ) : null}

      {!error && filtered.length > 0 ? (
        <ul className="space-y-2.5 animate-fade-up">
          {filtered.map((task) => {
            const dl = deadlineLabel(daysUntil(task.due_date));
            const projectName = projects.find((p) => p.id === task.project_id)?.name;
            return (
              <li
                key={task.id}
                className="card flex items-center gap-3 p-4 transition-all duration-200 hover:border-white/[0.12]"
              >
                <button
                  onClick={() => cycleStatus(task)}
                  className={`badge shrink-0 border transition-colors ${
                    task.status === "done"
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : task.status === "in_progress"
                        ? "border-accent-500/40 bg-accent-500/15 text-accent-300"
                        : "border-white/15 bg-white/[0.05] text-frost-300"
                  }`}
                  title="Click to change status"
                >
                  {TASK_STATUS_LABELS[task.status]}
                </button>
                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-sm font-medium ${
                      task.status === "done" ? "text-frost-500 line-through" : "text-frost-100"
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-frost-500">
                    {projectName ? <span className="text-accent-300/80">{projectName}</span> : null}
                    <PriorityBadge priority={task.priority} />
                    {task.due_date ? <DeadlineBadge tone={dl.tone}>{dl.text}</DeadlineBadge> : null}
                    {task.assignee ? (
                      <span className="flex items-center gap-1">
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-accent-500/20 text-[9px] font-bold text-accent-300">
                          {initials(task.assignee.full_name, task.assignee.email)}
                        </span>
                        {task.assignee.full_name ?? task.assignee.email}
                      </span>
                    ) : null}
                  </p>
                </div>
                <button
                  onClick={() => deleteTask(task.id)}
                  className="rounded-lg p-1.5 text-frost-500 transition-colors hover:bg-red-500/10 hover:text-red-300"
                  aria-label={`Delete ${task.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}