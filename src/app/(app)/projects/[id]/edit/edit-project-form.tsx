"use client";

import { useRouter } from "next/navigation";
import { updateProjectAction } from "@/app/actions/data";
import { ActionForm } from "@/components/action-form";
import { PROJECT_STATUS_LABELS, type ActionResult } from "@/lib/types";

export function EditProjectForm({
  project,
}: {
  project: {
    id: string;
    workspace_id: string;
    name: string;
    description: string;
    status: string;
    deadline: string;
  };
}) {
  const router = useRouter();

  async function action(prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
    const result = await updateProjectAction(prev, formData);
    if (result.ok) {
      router.push(`/projects/${project.id}`);
      router.refresh();
    }
    return result;
  }

  return (
    <ActionForm
      action={action}
      hidden={{ projectId: project.id, workspaceId: project.workspace_id }}
      fields={[
        { name: "name", label: "Project name", type: "text", required: true, defaultValue: project.name },
        { name: "description", label: "Description", type: "textarea", rows: 4, defaultValue: project.description },
        { name: "deadline", label: "Deadline", type: "date", defaultValue: project.deadline || undefined },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => ({ value, label })),
          defaultValue: project.status,
        },
      ]}
      submitLabel="Save changes"
      pendingLabel="Saving…"
    />
  );
}