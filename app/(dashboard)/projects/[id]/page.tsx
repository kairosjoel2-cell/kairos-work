import { requireSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { ProjectDetailClient } from "./detail-client";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireSession();
  const supabase = await createClient();

  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .single();

  if (!project) notFound();

  const { data: tasks } = await supabase
    .from("tasks")
    .select("*, assignee:profiles!tasks_assignee_id_fkey(id, email, full_name, avatar_url)")
    .eq("project_id", id)
    .order("created_at", { ascending: false });

  const { data: members } = await supabase
    .from("workspace_members")
    .select("user_id, role, profile:profiles!workspace_members_user_id_fkey(id, email, full_name, avatar_url)")
    .eq("workspace_id", project.workspace_id)
    .eq("status", "active");

  return (
    <ProjectDetailClient
      project={project}
      initialTasks={tasks ?? []}
      members={(members ?? []).map((m) => ({
        user_id: m.user_id,
        role: m.role,
        profile: Array.isArray(m.profile) ? m.profile[0] : m.profile,
      }))}
    />
  );
}