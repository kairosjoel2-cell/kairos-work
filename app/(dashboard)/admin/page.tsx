import { requireAdmin } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { AdminClient } from "./admin-client";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { user } = await requireAdmin();
  const supabase = await createClient();

  // Platform statistics via secure count queries
  const [profilesRes, wsRes, projectsRes, tasksRes] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("workspaces").select("id", { count: "exact", head: true }),
    supabase.from("projects").select("id", { count: "exact", head: true }),
    supabase.from("tasks").select("id", { count: "exact", head: true }),
  ]);

  const stats = {
    users: profilesRes.count ?? 0,
    workspaces: wsRes.count ?? 0,
    projects: projectsRes.count ?? 0,
    tasks: tasksRes.count ?? 0,
    myId: user.id,
  };

  return <AdminClient stats={stats} />;
}