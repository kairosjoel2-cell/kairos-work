import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceRole } from "@/lib/access";
import { AppShell } from "@/components/app-shell";
import { ErrorState, PageHeader, RoleBadge, formatDate } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { inviteMemberAction, revokeInviteAction, updateMemberRoleAction, removeMemberAction, updateWorkspaceAction } from "@/app/actions/data";
import { ROLE_LABELS } from "@/lib/types";

export const metadata: Metadata = { title: "Workspace" };
export const dynamic = "force-dynamic";

interface MemberRow {
  id: string;
  user_id: string;
  role: "owner" | "admin" | "member" | "viewer";
  profiles: { full_name: string } | { full_name: string }[] | null;
}

interface InviteRow {
  id: string;
  email: string;
  role: "owner" | "admin" | "member" | "viewer";
  token: string;
  status: "pending" | "accepted" | "revoked";
  created_at: string;
}

interface ProjectRow {
  id: string;
  name: string;
  status: "planning" | "active" | "on_hold" | "completed" | "archived";
}

export default async function WorkspaceDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: ws } = await supabase
    .from("workspaces")
    .select("id, name, description, owner_id")
    .eq("id", params.id)
    .maybeSingle();

  if (!ws) notFound();

  const access = await getWorkspaceRole(ws.id);
  if (!access) {
    return (
      <AppShell title="Workspace">
        <ErrorState title="No access" description="You are not a member of this workspace." />
      </AppShell>
    );
  }

  const isOwner = access.role === "owner";
  const canManage = isOwner || access.role === "admin";

  const { data: memberData } = await supabase
    .from("workspace_members")
    .select("id, user_id, role, profiles(full_name)")
    .eq("workspace_id", ws.id)
    .order("created_at", { ascending: true });

  const members = (memberData ?? []) as MemberRow[];

  const { data: inviteData } = canManage
    ? await supabase
        .from("invites")
        .select("id, email, role, token, status, created_at")
        .eq("workspace_id", ws.id)
        .order("created_at", { ascending: false })
    : { data: [] };

  const invites = (inviteData ?? []) as InviteRow[];
  const pendingInvites = invites.filter((i) => i.status === "pending");

  const { data: projectData } = await supabase
    .from("projects")
    .select("id, name, status")
    .eq("workspace_id", ws.id)
    .order("created_at", { ascending: false });

  const projects = (projectData ?? []) as ProjectRow[];

  const roleOptions = [
    { value: "admin", label: ROLE_LABELS.admin },
    { value: "member", label: ROLE_LABELS.member },
    { value: "viewer", label: ROLE_LABELS.viewer },
  ];

  const inviteRoleOptions = [
    { value: "admin", label: ROLE_LABELS.admin },
    { value: "member", label: ROLE_LABELS.member },
    { value: "viewer", label: ROLE_LABELS.viewer },
  ];

  return (
    <AppShell title={ws.name}>
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-500">
        <Link href="/workspaces" className="hover:text-ink-300">Workspaces</Link>
        <span className="mx-2">/</span>
        <span className="text-ink-300">{ws.name}</span>
      </nav>

      <PageHeader
        title={ws.name}
        subtitle={ws.description || "No description"}
        actions={
          <Link href={`/workspaces/${ws.id}/edit`} className="btn-ghost">
            {canManage ? "Edit workspace" : "View details"}
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Projects in this workspace */}
        <section aria-label="Workspace projects" className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">Projects</h3>
            {canManage || access.role === "member" ? (
              <Link href="/projects/new" className="text-sm text-accent-300 hover:text-accent-400">
                New project →
              </Link>
            ) : null}
          </div>

          {projects.length ? (
            <ul className="space-y-3">
              {projects.map((p) => (
                <li key={p.id}>
                  <Link href={`/projects/${p.id}`} className="panel panel-hover flex items-center justify-between p-4">
                    <span className="truncate font-medium text-ink-100">{p.name}</span>
                    <span className="badge border-base-600 bg-base-700/50 text-ink-400">
                      {p.status.replace("_", " ")}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="panel px-6 py-10 text-center text-sm text-ink-500">
              No projects in this workspace yet.
            </div>
          )}

          {/* Members */}
          <h3 className="mb-4 mt-8 font-display text-base font-semibold">Members ({members.length})</h3>
          <ul className="space-y-3">
            {members.map((m) => {
              const name = Array.isArray(m.profiles) ? m.profiles[0]?.full_name : m.profiles?.full_name;
              const isSelf = m.user_id === user.id;
              return (
                <li key={m.id} className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-accent-500 to-accent-600 text-sm font-semibold text-white">
                      {(name ?? "M").trim()[0]?.toUpperCase() ?? "M"}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-ink-100">
                        {name || "Member"} {isSelf ? "(you)" : ""}
                      </p>
                      <p className="text-xs text-ink-500">{ROLE_LABELS[m.role]}</p>
                    </div>
                  </div>

                  {isOwner && !isSelf ? (
                    <div className="flex items-center gap-2">
                      <form action={updateMemberRoleAction} className="flex items-center gap-2">
                        <input type="hidden" name="workspaceId" value={ws.id} />
                        <input type="hidden" name="memberId" value={m.id} />
                        <label className="sr-only" htmlFor={`role-${m.id}`}>Role</label>
                        <select id={`role-${m.id}`} name="role" defaultValue={m.role} className="input !w-auto !py-1.5 text-xs">
                          {roleOptions.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                        <button type="submit" className="btn-ghost !px-2.5 !py-1.5 text-xs">Set</button>
                      </form>
                      <form action={removeMemberAction}>
                        <input type="hidden" name="workspaceId" value={ws.id} />
                        <input type="hidden" name="memberId" value={m.id} />
                        <button type="submit" className="btn-danger !px-2.5 !py-1.5 text-xs">Remove</button>
                      </form>
                    </div>
                  ) : (
                    <RoleBadge role={m.role} />
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* Sidebar: invites + settings */}
        <aside className="space-y-6">
          {canManage ? (
            <section aria-label="Invite members" className="panel p-6">
              <h3 className="mb-4 font-display text-base font-semibold">Invite a member</h3>
              <ActionForm
                action={inviteMemberAction}
                hidden={{ workspaceId: ws.id }}
                fields={[
                  { name: "email", label: "Email", type: "email", required: true, placeholder: "teammate@studio.com" },
                  { name: "role", label: "Role", type: "select", options: inviteRoleOptions, defaultValue: "member" },
                ]}
                submitLabel="Create invite"
                pendingLabel="Creating…"
                resetOnSuccess
              />
              <p className="mt-3 text-xs text-ink-500">
                Share the generated invite link with your teammate. They accept it after signing in.
              </p>

              {pendingInvites.length ? (
                <div className="mt-6">
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">
                    Pending invites
                  </h4>
                  <ul className="space-y-2">
                    {pendingInvites.map((i) => (
                      <li key={i.id} className="flex items-center justify-between gap-2 rounded-xl border border-base-600 bg-base-900/60 px-3 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm text-ink-200">{i.email}</p>
                          <p className="text-xs text-ink-500">{ROLE_LABELS[i.role]}</p>
                        </div>
                        <form action={revokeInviteAction}>
                          <input type="hidden" name="inviteId" value={i.id} />
                          <button type="submit" className="btn-danger !px-2 !py-1 text-xs">Revoke</button>
                        </form>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          ) : null}

          {isOwner ? (
            <section aria-label="Workspace settings" className="panel p-6">
              <h3 className="mb-4 font-display text-base font-semibold">Workspace settings</h3>
              <ActionForm
                action={updateWorkspaceAction}
                hidden={{ workspaceId: ws.id }}
                fields={[
                  { name: "name", label: "Name", type: "text", required: true, defaultValue: ws.name },
                  { name: "description", label: "Description", type: "textarea", rows: 3, defaultValue: ws.description ?? "" },
                ]}
                submitLabel="Save settings"
                pendingLabel="Saving…"
              />
            </section>
          ) : null}

          {isOwner ? (
            <section aria-label="Danger zone" className="panel border-red-500/20 p-6">
              <h3 className="font-display text-base font-semibold text-red-300">Delete workspace</h3>
              <p className="mt-1.5 text-sm text-ink-400">
                Removes the workspace, its projects, tasks and memberships. This cannot be undone.
              </p>
              <form action={deleteWorkspaceAction} className="mt-4">
                <input type="hidden" name="workspaceId" value={ws.id} />
                <button type="submit" className="btn-danger">Delete workspace</button>
              </form>
            </section>
          ) : null}
        </aside>
      </div>
    </AppShell>
  );
}
