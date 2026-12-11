import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard, formatDate } from "@/components/ui";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

interface PlatformRow {
  id: string;
  full_name: string;
  role: string;
  created_at: string;
}

interface WsStatRow {
  id: string;
  name: string;
  created_at: string;
  workspace_members: { user_id: string }[] | null;
  projects: { id: string }[] | null;
}

export default async function AdminPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Server-side role check before any admin data is queried.
  const { data: profileRow } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileRow?.role !== "admin") {
    return (
      <AppShell title="Admin console">
        <PageHeader title="Admin console" />
        <div className="panel p-8 text-center">
          <h2 className="font-display text-xl font-semibold">Access denied</h2>
          <p className="mt-2 text-sm text-ink-400">
            This area is restricted to platform administrators.
          </p>
          <Link href="/dashboard" className="btn-ghost mt-4">Back to dashboard</Link>
        </div>
      </AppShell>
    );
  }

  // Users list (profiles readable by platform admins via RLS policy).
  const { data: usersData } = await supabase
    .from("profiles")
    .select("id, full_name, role, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  const users = (usersData ?? []) as PlatformRow[];

  // Workspace stats with embedded member and project relations.
  const { data: wsData } = await supabase
    .from("workspaces")
    .select("id, name, created_at, workspace_members(user_id), projects(id)")
    .order("created_at", { ascending: false })
    .limit(50);

  const workspaces = (wsData ?? []) as WsStatRow[];

  const totalProjects = workspaces.reduce(
    (acc, w) => acc + (w.projects?.length ?? 0),
    0
  );
  const totalMembers = workspaces.reduce(
    (acc, w) => acc + (w.workspace_members?.length ?? 0),
    0
  );

  return (
    <AppShell title="Admin console">
      <PageHeader
        title="Admin console"
        subtitle="Platform-wide user and workspace management. Admin-only."
      />

      <section aria-label="Platform statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered users (recent)" value={users.length} hint="Latest 100" accent />
        <StatCard label="Workspaces (recent)" value={workspaces.length} hint="Latest 50" />
        <StatCard label="Projects in recent workspaces" value={totalProjects} />
        <StatCard label="Memberships in recent workspaces" value={totalMembers} />
      </section>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section aria-label="User management" className="panel p-6">
          <h3 className="font-display text-base font-semibold">Users</h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wider text-ink-500">
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">Joined</th>
                  <th className="pb-3">Platform role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-t border-base-700">
                    <td className="py-3 pr-4 text-ink-100">{u.full_name || "—"}</td>
                    <td className="py-3 pr-4 text-ink-400">{formatDate(u.created_at)}</td>
                    <td className="py-3 text-ink-400">{u.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-ink-500">
            Emails live in Supabase Auth (not in profiles) and are not exposed to the
            anon client. Use the Supabase dashboard for email-level administration.
          </p>
        </section>

        <section aria-label="Workspace management" className="panel p-6">
          <h3 className="font-display text-base font-semibold">Workspaces</h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wider text-ink-500">
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">Projects</th>
                  <th className="pb-3 pr-4">Members</th>
                  <th className="pb-3">Created</th>
                </tr>
              </thead>
              <tbody>
                {workspaces.map((w) => (
                  <tr key={w.id} className="border-t border-base-700">
                    <td className="py-3 pr-4 text-ink-100">{w.name}</td>
                    <td className="py-3 pr-4 text-ink-400">{w.projects?.length ?? 0}</td>
                    <td className="py-3 pr-4 text-ink-400">{w.workspace_members?.length ?? 0}</td>
                    <td className="py-3 text-ink-400">{formatDate(w.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
