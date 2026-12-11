"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, FolderKanban, Calendar, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { StatusBadge } from "@/components/badges";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/states";
import { useToast } from "@/components/toast";
import { formatDate, percent, deadlineLabel, daysUntil } from "@/lib/utils";
import { PROJECT_STATUS_LABELS, type Project, type Workspace, type ProjectStatus } from "@/lib/types";

interface NewProjectModalProps {
  workspaces: Workspace[];
  onClose: () => void;
  onCreated: (p: Project) => void;
}

function ProjectModal({ workspaces, onClose, onCreated }: NewProjectModalProps) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("planning");
  const [deadline, setDeadline] = useState("");
  const [workspaceId, setWorkspaceId] = useState(workspaces[0]?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, status, deadline, workspaceId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to create project");
        return;
      }
      onCreated(json.project);
      toast("Project created", "success");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in">
      <div className="card w-full max-w-lg p-6 animate-fade-up max-h-[90vh] overflow-y-auto">
        <h2 className="font-display text-lg font-semibold text-white">New project</h2>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="project-name" className="label">Name</label>
            <input
              id="project-name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Website redesign"
              maxLength={80}
              required
            />
          </div>
          <div>
            <label htmlFor="project-desc" className="label">Description</label>
            <textarea
              id="project-desc"
              className="input min-h-20 resize-y"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this project about?"
              maxLength={1000}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="project-status" className="label">Status</label>
              <select
                id="project-status"
                className="input"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              >
                {Object.entries(PROJECT_STATUS_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="project-deadline" className="label">Deadline</label>
              <input
                id="project-deadline"
                type="date"
                className="input"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label htmlFor="project-workspace" className="label">Workspace</label>
            <select
              id="project-workspace"
              className="input"
              value={workspaceId}
              onChange={(e) => setWorkspaceId(e.target.value)}
              required
            >
              {workspaces.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>
          {error ? <p className="text-sm text-red-400">{error}</p> : null}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? "Creating…" : "Create project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ProjectsClient({ openNew }: { openNew: boolean }) {
  const { toast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(openNew);
  const [filter, setFilter] = useState<string>("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pRes, wRes] = await Promise.all([fetch("/api/projects"), fetch("/api/workspaces")]);
      if (!pRes.ok || !wRes.ok) {
        setError("Failed to load projects");
        return;
      }
      const pJson = await pRes.json();
      const wJson = await wRes.json();
      setProjects(pJson.projects ?? []);
      setWorkspaces(wJson.workspaces ?? []);
    } catch {
      setError("Network error while loading projects");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this project and all its tasks? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.id !== id));
        toast("Project deleted", "success");
      } else {
        const json = await res.json();
        toast(json.error ?? "Failed to delete project", "error");
      }
    } catch {
      toast("Network error", "error");
    } finally {
      setDeletingId(null);
    }
  }

  const filtered =
    filter === "all" ? projects : projects.filter((p) => p.status === filter);

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between animate-fade-up">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Projects</h1>
          <p className="muted mt-1">Plan, track and ship your work.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary"
          disabled={workspaces.length === 0}
          title={workspaces.length === 0 ? "Create a workspace first" : undefined}
        >
          <Plus className="h-4 w-4" /> New project
        </button>
      </div>

      {error ? <ErrorState message={error} onRetry={load} /> : null}

      {workspaces.length === 0 && !error ? (
        <EmptyState
          icon={<FolderKanban className="h-10 w-10" />}
          title="No workspace yet"
          description="Create a workspace first, then add projects to it."
          action={
            <a href="/workspaces" className="btn-primary">
              Go to workspaces
            </a>
          }
        />
      ) : null}

      {!error && workspaces.length > 0 ? (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {["all", ...Object.keys(PROJECT_STATUS_LABELS)].map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ${
                  filter === s
                    ? "bg-accent-500 text-white"
                    : "border border-white/10 bg-white/[0.04] text-frost-300 hover:border-white/20"
                }`}
              >
                {s === "all" ? "All" : PROJECT_STATUS_LABELS[s as ProjectStatus]}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<FolderKanban className="h-10 w-10" />}
              title={filter === "all" ? "No projects yet" : "No projects with this status"}
              description="Create your first project to get started."
              action={
                <button onClick={() => setShowModal(true)} className="btn-primary">
                  <Plus className="h-4 w-4" /> New project
                </button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 animate-fade-up">
              {filtered.map((project) => {
                const dl = deadlineLabel(daysUntil(project.deadline));
                return (
                  <a
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="card group relative flex flex-col p-5 transition-all duration-300 hover:border-accent-500/30 hover:shadow-glow"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-semibold text-frost-100 group-hover:text-white">
                        {project.name}
                      </h3>
                      <StatusBadge status={project.status} />
                    </div>
                    <p className="mt-2 line-clamp-2 min-h-10 text-sm text-frost-400">
                      {project.description || "No description"}
                    </p>
                    <div className="mt-4 flex items-center gap-2 text-xs text-frost-500">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{project.deadline ? formatDate(project.deadline) : "No deadline"}</span>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <DeadlineBadge tone={dl.tone}>{dl.text}</DeadlineBadge>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          handleDelete(project.id);
                        }}
                        disabled={deletingId === project.id}
                        className="rounded-lg p-1.5 text-frost-500 opacity-0 transition-all duration-200 hover:bg-red-500/10 hover:text-red-300 focus:opacity-100 group-hover:opacity-100"
                        aria-label={`Delete ${project.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </>
      ) : null}

      {showModal && workspaces.length > 0 ? (
        <ProjectModal
          workspaces={workspaces}
          onClose={() => setShowModal(false)}
          onCreated={(p) => {
            setProjects((prev) => [p, ...prev]);
            setShowModal(false);
          }}
        />
      ) : null}
    </div>
  );
}