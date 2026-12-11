"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Users, Trash2, UserPlus, Crown, Shield as ShieldIcon, Eye } from "lucide-react";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/states";
import { useToast } from "@/components/toast";
import type { Workspace, WorkspaceMember, WorkspaceRole } from "@/lib/types";

type WsWithRole = Workspace & { myRole?: WorkspaceRole };

const ROLE_META: Record<WorkspaceRole, { icon: typeof Crown; classes: string }> = {
  owner: { icon: Crown, classes: "bg-amber-500/15 text-amber-300" },
  admin: { icon: ShieldIcon, classes: "bg-accent-500/15 text-accent-300" },
  member: { icon: Users, classes: "bg-white/[0.06] text-frost-300" },
  viewer: { icon: Eye, classes: "bg-white/[0.06] text-frost-400" },
};

function CreateWorkspaceModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (w: WsWithRole) => void;
}) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to create workspace");
        return;
      }
      onCreated(json.workspace);
      toast("Workspace created", "success");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in">
      <div className="card w-full max-w-md p-6 animate-fade-up">
        <h2 className="font-display text-lg font-semibold text-white">New workspace</h2>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="ws-name" className="label">Name</label>
            <input
              id="ws-name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Acme Team"
              maxLength={60}
              required
            />
          </div>
          <div>
            <label htmlFor="ws-desc" className="label">Description</label>
            <textarea
              id="ws-desc"
              className="input min-h-20 resize-y"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={300}
            />
          </div>
          {error ? <p className="text-sm text-red-400">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? "Creating…" : "Create workspace"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function InviteModal({
  workspaceId,
  onClose,
  onInvited,
}: {
  workspaceId: string;
  onClose: () => void;
  onInvited: () => void;
}) {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "member" | "viewer">("member");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to add member");
        return;
      }
      toast("Member added to workspace", "success");
      onInvited();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in">
      <div className="card w-full max-w-md p-6 animate-fade-up">
        <h2 className="font-display text-lg font-semibold text-white">Add team member</h2>
        <p className="muted mt-1">They must already have a KAIROS account with this email.</p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="invite-email" className="label">Email</label>
            <input
              id="invite-email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teammate@company.com"
              required
            />
          </div>
          <div>
            <label htmlFor="invite-role" className="label">Role</label>
            <select
              id="invite-role"
              className="input"
              value={role}
              onChange={(e) => setRole(e.target.value as typeof role)}
            >
              <option value="admin">Admin — manage projects and members</option>
              <option value="member">Member — create and edit work</option>
              <option value="viewer">Viewer — read-only access</option>
            </select>
          </div>
          {error ? <p className="text-sm text-red-400">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? "Adding…" : "Add member"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function WorkspaceCard({
  workspace,
  memberCount,
  projectCount,
  canManage,
  onDeleted,
  onOpenInvite,
}: {
  workspace: WsWithRole;
  memberCount: number;
  projectCount: number;
  canManage: boolean;
  onDeleted: (id: string) => void;
  onOpenInvite: (ws: Workspace) => void;
}) {
  const { toast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  async function loadMembers() {
    setLoadingMembers(true);
    try {
      const res = await fetch(`/api/workspaces/${workspace.id}/members`);
      if (res.ok) {
        const json = await res.json();
        setMembers(json.members ?? []);
      }
    } finally {
      setLoadingMembers(false);
    }
  }

  function toggleExpand() {
    if (!expanded && members.length === 0) loadMembers();
    setExpanded((v) => !v);
  }

  async function changeRole(memberId: string, role: string) {
    const res = await fetch(`/api/workspaces/${workspace.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId, role }),
    });
    if (res.ok) {
      toast("Role updated", "success");
      loadMembers();
    } else {
      const json = await res.json();
      toast(json.error ?? "Failed to update role", "error");
    }
  }

  async function removeMember(memberId: string) {
    if (!window.confirm("Remove this member from the workspace?")) return;
    const res = await fetch(`/api/workspaces/${workspace.id}/members?memberId=${memberId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast("Member removed", "success");
      loadMembers();
    } else {
      const json = await res.json();
      toast(json.error ?? "Failed to remove member", "error");
    }
  }

  const myRole = workspace.myRole ?? "member";
  const RoleIcon = ROLE_META[myRole].icon;

  return (
    <div className="card p-5 transition-all duration-300 hover:border-accent-500/25 animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-accent-500/30 to-accent-700/20 font-display text-base font-bold text-accent-200">
            {workspace.name.slice(0, 2).toUpperCase()}
          </span>
          <div>
            <h3 className="font-display font-semibold text-frost-100">{workspace.name}</h3>
            <p className="text-xs text-frost-500">
              {memberCount} member{memberCount === 1 ? "" : "s"} · {projectCount} project{projectCount === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <span className={`badge ${ROLE_META[myRole].classes}`}>
          <RoleIcon className="h-3 w-3" />
          {myRole}
        </span>
      </div>
      {workspace.description ? (
        <p className="mt-3 line-clamp-2 text-sm text-frost-400">{workspace.description}</p>
      ) : null}

      <div className="mt-4 flex items-center gap-2">
        <button onClick={toggleExpand} className="btn-secondary flex-1 !py-2 text-xs">
          {expanded ? "Hide members" : "View members"}
        </button>
        {canManage ? (
          <button onClick={() => onOpenInvite(workspace)} className="btn-secondary flex-1 !py-2 text-xs">
            <UserPlus className="h-3.5 w-3.5" /> Add member
          </button>
        ) : null}
      </div>

      {expanded ? (
        <div className="mt-4 space-y-2 border-t border-white/[0.06] pt-4">
          {loadingMembers && members.length === 0 ? (
            <div className="shimmer h-10" />
          ) : members.length === 0 ? (
            <p className="text-xs text-frost-500">No members to show.</p>
          ) : (
            members.map((m) => {
              const profile = Array.isArray(m.profile) ? m.profile[0] : m.profile;
              return (
                <div key={m.id} className="flex items-center justify-between gap-2 rounded-xl bg-ink-800/60 px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-500/20 font-display text-[11px] font-bold text-accent-300">
                      {(profile?.full_name ?? profile?.email ?? "?").slice(0, 2).toUpperCase()}
                    </span>
                    <span className="min-w-0 truncate text-sm text-frost-200">
                      {profile?.full_name ?? profile?.email ?? m.invited_email}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {canManage ? (
                      <select
                        value={m.role}
                        onChange={(e) => changeRole(m.id, e.target.value)}
                        className="rounded-lg border border-white/10 bg-ink-700 px-2 py-1 text-xs text-frost-200 outline-none"
                        aria-label="Change role"
                      >
                        {(["owner", "admin", "member", "viewer"] as WorkspaceRole[]).map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-xs text-frost-400">{m.role}</span>
                    )}
                    {canManage ? (
                      <button
                        onClick={() => removeMember(m.id)}
                        className="rounded p-1 text-frost-500 hover:text-red-300"
                        aria-label="Remove member"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}

export function WorkspacesClient() {
  const { toast } = useToast();
  const [workspaces, setWorkspaces] = useState<WsWithRole[]>([]);
  const [counts, setCounts] = useState<Record<string, { members: number; projects: number }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [inviteWs, setInviteWs] = useState<Workspace | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/workspaces");
      if (!res.ok) {
        setError("Failed to load workspaces");
        return;
      }
      const json = await res.json();
      const ws: WsWithRole[] = json.workspaces ?? [];
      setWorkspaces(ws);

      const entries = await Promise.all(
        ws.map(async (w) => {
          const [mRes, pRes] = await Promise.all([
            fetch(`/api/workspaces/${w.id}/members`),
            fetch(`/api/projects?workspaceId=${w.id}`),
          ]);
          const mJson = mRes.ok ? await mRes.json() : { members: [] };
          const pJson = pRes.ok ? await pRes.json() : { projects: [] };
          return [
            w.id,
            { members: (mJson.members ?? []).length, projects: (pJson.projects ?? []).length },
          ] as const;
        })
      );
      setCounts(Object.fromEntries(entries));
    } catch {
      setError("Network error while loading workspaces");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function deleteWorkspace(id: string) {
    if (!window.confirm("Delete this workspace, its projects and tasks? This cannot be undone.")) return;
    const res = await fetch(`/api/workspaces/${id}`, { method: "DELETE" });
    if (res.ok) {
      setWorkspaces((prev) => prev.filter((w) => w.id !== id));
      toast("Workspace deleted", "success");
    } else {
      const json = await res.json();
      toast(json.error ?? "Failed to delete workspace", "error");
    }
  }

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between animate-fade-up">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Workspaces</h1>
          <p className="muted mt-1">Your teams and shared spaces.</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> New workspace
        </button>
      </div>

      {error ? <ErrorState message={error} onRetry={load} /> : null}

      {!error && workspaces.length === 0 ? (
        <EmptyState
          icon={<Users className="h-10 w-10" />}
          title="No workspaces yet"
          description="Create your first workspace to collaborate with your team."
          action={
            <button onClick={() => setShowCreate(true)} className="btn-primary">
              <Plus className="h-4 w-4" /> New workspace
            </button>
          }
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {workspaces.map((w) => (
          <WorkspaceCard
            key={w.id}
            workspace={w}
            memberCount={counts[w.id]?.members ?? 1}
            projectCount={counts[w.id]?.projects ?? 0}
            canManage={w.myRole === "owner" || w.myRole === "admin"}
            onDeleted={deleteWorkspace}
            onOpenInvite={setInviteWs}
          />
        ))}
      </div>

      <p className="text-xs text-frost-500">
        Workspace owners can delete a workspace from here. Owners and admins can add members,
        change roles and remove people.
      </p>

      {showCreate ? (
        <CreateWorkspaceModal
          onClose={() => setShowCreate(false)}
          onCreated={(ws) => {
            setWorkspaces((prev) => [...prev, ws]);
            setShowCreate(false);
            load();
          }}
        />
      ) : null}

      {inviteWs ? (
        <InviteModal
          workspaceId={inviteWs.id}
          onClose={() => setInviteWs(null)}
          onInvited={() => {
            setInviteWs(null);
            load();
          }}
        />
      ) : null}
    </div>
  );
}