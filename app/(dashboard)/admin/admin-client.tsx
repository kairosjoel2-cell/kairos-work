"use client";

import { useCallback, useEffect, useState } from "react";
import { Users, Building2, FolderKanban, ListTodo, Trash2, Search } from "lucide-react";
import { ErrorState, PageSkeleton } from "@/components/states";
import { useToast } from "@/components/toast";
import { formatDate } from "@/lib/utils";

interface AdminUser {
  id: string;
  email: string;
  full_name: string | null;
  role: "member" | "admin";
  created_at: string;
}

interface AdminWorkspace {
  id: string;
  name: string;
  slug: string;
  created_at: string;
  owner?: { email: string; full_name: string | null } | null;
}

export function AdminClient({
  stats,
}: {
  stats: { users: number; workspaces: number; projects: number; tasks: number; myId: string };
}) {
  const { toast } = useToast();
  const [tab, setTab] = useState<"users" | "workspaces">("users");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [workspaces, setWorkspaces] = useState<AdminWorkspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [uRes, wRes] = await Promise.all([
        fetch("/api/admin/users"),
        fetch("/api/admin/workspaces"),
      ]);
      if (uRes.status === 403 || wRes.status === 403) {
        setError("Admin access required");
        return;
      }
      const uJson = await uRes.json();
      const wJson = await wRes.json();
      setUsers(uJson.users ?? []);
      setWorkspaces(wJson.workspaces ?? []);
    } catch {
      setError("Network error while loading admin data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function setRole(userId: string, role: string) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, role }),
    });
    if (res.ok) {
      toast("Role updated", "success");
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: role as AdminUser["role"] } : u)));
    } else {
      const json = await res.json();
      toast(json.error ?? "Failed to update role", "error");
    }
  }

  async function deleteUser(userId: string) {
    if (!window.confirm("Permanently delete this user and all their data? This cannot be undone.")) return;
    const res = await fetch(`/api/admin/users?userId=${userId}`, { method: "DELETE" });
    if (res.ok) {
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      toast("User deleted", "success");
    } else {
      const json = await res.json();
      toast(json.error ?? "Failed to delete user", "error");
    }
  }

  async function deleteWorkspace(workspaceId: string) {
    if (!window.confirm("Delete this workspace and all its content? This cannot be undone.")) return;
    const res = await fetch(`/api/admin/workspaces?workspaceId=${workspaceId}`, { method: "DELETE" });
    if (res.ok) {
      setWorkspaces((prev) => prev.filter((w) => w.id !== workspaceId));
      toast("Workspace deleted", "success");
    } else {
      const json = await res.json();
      toast(json.error ?? "Failed to delete workspace", "error");
    }
  }

  const statCards = [
    { label: "Users", value: stats.users, icon: Users },
    { label: "Workspaces", value: stats.workspaces, icon: Building2 },
    { label: "Projects", value: stats.projects, icon: FolderKanban },
    { label: "Tasks", value: stats.tasks, icon: ListTodo },
  ];

  const filteredUsers = users.filter(
    (u) =>
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.full_name ?? "").toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div className="animate-fade-up">
        <h1 className="font-display text-2xl font-bold text-white">Administration</h1>
        <p className="muted mt-1">Platform-wide user and workspace management.</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-fade-up">
        {statCards.map((s) => (
          <div key={s.label} className="card p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-frost-400">{s.label}</span>
              <s.icon className="h-4 w-4 text-accent-400" />
            </div>
            <p className="mt-3 font-display text-3xl font-bold text-white">{s.value}</p>
          </div>
        ))}
      </section>

      {error ? <ErrorState message={error} onRetry={load} /> : null}

      {!error ? (
        <div className="card overflow-hidden animate-fade-up">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] p-4">
            <div className="flex gap-2">
              <button
                onClick={() => setTab("users")}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  tab === "users" ? "bg-accent-500/15 text-accent-300" : "text-frost-300 hover:bg-white/5"
                }`}
              >
                Users
              </button>
              <button
                onClick={() => setTab("workspaces")}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  tab === "workspaces" ? "bg-accent-500/15 text-accent-300" : "text-frost-300 hover:bg-white/5"
                }`}
              >
                Workspaces
              </button>
            </div>
            {tab === "users" ? (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-frost-500" />
                <input
                  className="input !py-2 pl-9 w-48 sm:w-64"
                  placeholder="Search users…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search users"
                />
              </div>
            ) : null}
          </div>

          {tab === "users" ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.06] text-xs uppercase tracking-wider text-frost-500">
                    <th className="px-4 py-3 font-medium">User</th>
                    <th className="px-4 py-3 font-medium">Joined</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="border-b border-white/[0.04] transition-colors hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-500/20 font-display text-xs font-bold text-accent-300">
                            {(u.full_name ?? u.email).slice(0, 2).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-frost-100">{u.full_name ?? "—"}</p>
                            <p className="truncate text-xs text-frost-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-frost-400">{formatDate(u.created_at)}</td>
                      <td className="px-4 py-3">
                        <select
                          value={u.role}
                          onChange={(e) => setRole(u.id, e.target.value)}
                          disabled={u.id === stats.myId}
                          className="rounded-lg border border-white/10 bg-ink-700 px-2.5 py-1.5 text-xs text-frost-200 outline-none disabled:opacity-40"
                        >
                          <option value="member">member</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => deleteUser(u.id)}
                          disabled={u.id === stats.myId}
                          className="rounded-lg p-2 text-frost-500 transition-colors hover:bg-red-500/10 hover:text-red-300 disabled:opacity-30 disabled:hover:bg-transparent"
                          aria-label={`Delete ${u.email}`}
                          title={u.id === stats.myId ? "You cannot delete your own account" : "Delete user"}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredUsers.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-frost-500">No users found.</p>
              ) : null}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.06] text-xs uppercase tracking-wider text-frost-500">
                    <th className="px-4 py-3 font-medium">Workspace</th>
                    <th className="px-4 py-3 font-medium">Owner</th>
                    <th className="px-4 py-3 font-medium">Created</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {workspaces.map((w) => (
                    <tr key={w.id} className="border-b border-white/[0.04] transition-colors hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        <p className="text-frost-100">{w.name}</p>
                        <p className="text-xs text-frost-500">/{w.slug}</p>
                      </td>
                      <td className="px-4 py-3 text-frost-400">
                        {w.owner?.full_name ?? w.owner?.email ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-frost-400">{formatDate(w.created_at)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => deleteWorkspace(w.id)}
                          className="rounded-lg p-2 text-frost-500 transition-colors hover:bg-red-500/10 hover:text-red-300"
                          aria-label={`Delete ${w.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {workspaces.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-frost-500">No workspaces found.</p>
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}