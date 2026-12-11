"use client";

import { useState } from "react";
import { ArrowLeft, Plus, Trash2, Calendar } from "lucide-react";
import Link from "next/link";
import { StatusBadge, PriorityBadge, DeadlineBadge } from "@/components/badges";
import { EmptyState } from "@/components/states";
import { useToast } from "@/components/toast";
import { formatDate, percent, deadlineLabel, daysUntil, initials } from "@/lib/utils";
import {
  PROJECT_STATUS_LABELS,
  TASK_STATUS_LABELS,
  TASK_PRIORITY_LABELS,
  type Project,
  type Task,
  type TaskStatus,
  type TaskPriority,
  type WorkspaceRole,
} from "@/lib/types";

interface MemberLite {
  user_id: string;
  role: WorkspaceRole;
  profile?: { id: string; email: string; full_name: string | null; avatar_url: string | null } | null;
}

interface Props {
  project: Project;
  initialTasks: Task[];
  members: MemberLite[];
}

export function ProjectDetailClient({ project, initialTasks, members }: Props) {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [status, setStatus] = useState(project.status);
  const [savingStatus, setSavingStatus] = useState(false);

  const done = tasks.filter((t) => t.status === "done").length;
  const pct = percent(done, tasks.length);
  const dl = deadlineLabel(daysUntil(project.deadline));

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function changeStatus(next: Project["status"]) {
    setSavingStatus(true);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (res.ok) {
        setStatus(next);
        toast("Project status updated", "success");
      } else {
        const json = await res.json();
        toast(json.error ?? "Failed to update status", "error");
      }
    } catch {
      toast("Network error", "error");
    } finally {
      setSavingStatus(false);
    }
  }

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          status: "todo",
          priority,
          dueDate,
          assigneeId,
          projectId: project.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error ?? "Failed to create task");
        return;
      }
      setTasks((prev) => [json.task, ...prev]);
      setTitle("");
      setDescription("");
      setPriority("medium");
      setDueDate("");
      setAssigneeId("");
      setShowTaskForm(false);
      toast("Task added", "success");
    } catch {
      setFormError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleTask(task: Task) {
    const next = task.status === "done" ? "todo" : "done";
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: next } : t)));
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (!res.ok) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: task.status } : t)));
      const json = await res.json();
      toast(json.error ?? "Failed to update task", "error");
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
    }
  }

  return (
    <div className="space-y-6">
      <Link href="/projects" className="inline-flex items-center gap-2 text-sm text-frost-400 transition-colors hover:text-frost-100">
        <ArrowLeft className="h-4 w-4" /> All projects
      </Link>

      {/* Header */}
      <div className="card p-6 animate-fade-up">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-2xl font-bold text-white">{project.name}</h1>
              <StatusBadge status={status} />
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-frost-300">
              {project.description || "No description yet."}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-frost-500">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {project.deadline ? formatDate(project.deadline) : "No deadline"}
              </span>
              <DeadlineBadge tone={dl.tone}>{dl.text}</DeadlineBadge>
            </div>
          </div>
          <div className="shrink-0">
            <label htmlFor="project-status-select" className="label">
              Status
            </label>
            <select
              id="project-status-select"
              value={status}
              disabled={savingStatus}
              onChange={(e) => changeStatus(e.target.value as Project["status"])}
              className="input w-44"
            >
              {Object.entries(PROJECT_STATUS_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-frost-400">
            <span>Progress</span>
            <span>{done}/{tasks.length} tasks · {pct}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent-600 to-accent-400 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Tasks */}
      <div className="flex items-center justify-between animate-fade-up">
        <h2 className="section-title">Tasks</h2>
        <button onClick={() => setShowTaskForm((v) => !v)} className="btn-primary">
          <Plus className="h-4 w-4" /> Add task
        </button>
      </div>

      {showTaskForm ? (
        <form onSubmit={addTask} className="card space-y-4 p-6 animate-fade-up">
          <div>
            <label htmlFor="task-title" className="label">Title</label>
            <input
              id="task-title"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Design the landing page"
              maxLength={140}
              required
            />
          </div>
          <div>
            <label htmlFor="task-desc" className="label">Description</label>
            <textarea
              id="task-desc"
              className="input min-h-20 resize-y"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="task-priority" className="label">Priority</label>
              <select id="task-priority" className="input" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
                {Object.entries(TASK_PRIORITY_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-due" className="label">Due date</label>
              <input id="task-due" type="date" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div>
              <label htmlFor="task-assignee" className="label">Assignee</label>
              <select id="task-assignee" className="input" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.profile?.full_name ?? m.profile?.email}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {formError ? <p className="text-sm text-red-400">{formError}</p> : null}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowTaskForm(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? "Adding…" : "Add task"}
            </button>
          </div>
        </form>
      ) : null}

      {tasks.length === 0 ? (
        <EmptyState
          icon={<Plus className="h-10 w-10" />}
          title="No tasks yet"
          description="Break this project down into tasks to track progress."
          action={
            <button onClick={() => setShowTaskForm(true)} className="btn-primary">
              <Plus className="h-4 w-4" /> Add task
            </button>
          }
        />
      ) : (
        <ul className="space-y-2.5 animate-fade-up">
          {tasks.map((task) => {
            const tdl = deadlineLabel(daysUntil(task.due_date));
            return (
              <li
                key={task.id}
                className="card flex items-center gap-3 p-4 transition-all duration-200 hover:border-white/[0.12]"
              >
                <button
                  onClick={() => toggleTask(task)}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all duration-200 ${
                    task.status === "done"
                      ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                      : "border-white/20 hover:border-accent-400"
                  }`}
                  aria-label={task.status === "done" ? "Mark as not done" : "Mark as done"}
                >
                  {task.status === "done" ? (
                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  ) : null}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-sm font-medium ${task.status === "done" ? "text-frost-500 line-through" : "text-frost-100"}`}>
                    {task.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-frost-500">
                    <PriorityBadge priority={task.priority} />
                    {task.due_date ? (
                      <DeadlineBadge tone={tdl.tone}>{tdl.text}</DeadlineBadge>
                    ) : null}
                    {task.assignee ? (
                      <span className="flex items-center gap-1">
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-accent-500/20 text-[9px] font-bold text-accent-300">
                          {initials(task.assignee.full_name, task.assignee.email)}
                        </span>
                        {task.assignee.full_name ?? task.assignee.email}
                      </span>
                    ) : null}
                  </div>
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
      )}
    </div>
  );
}