"use client";

import { useRouter } from "next/navigation";
import { createProjectAction } from "@/app/actions/data";
import { ActionForm } from "@/components/action-form";
import { PROJECT_STATUS_LABELS, type ActionResult } from "@/lib/types";

export function CreateProjectForm({
  workspaceOptions,
}: {
  workspaceOptions: { value: string; label: string }[];
}) {
  const router = useRouter();

  async function action(prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
    const result = await createProjectAction(prev, formData);
    if (result.ok && result.data) {
      router.push(`/projects/${result.data}`);
      router.refresh();
    }
    return result;
  }

  return (
    <ActionForm
      action={action}
      fields={[
        { name: "workspaceId", label: "Workspace", type: "select", required: true, options: workspaceOptions },
        { name: "name", label: "Project name", type: "text", required: true, placeholder: "Q1 marketing site" },
        { name: "description", label: "Description", type: "textarea", placeholder: "What is this project about?", rows: 4 },
        { name: "deadline", label: "Deadline", type: "date" },
        {
          name: "status",
          label: "Initial status",
          type: "select",
          options: Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => ({ value, label })),
          defaultValue: "planning",
        },
      ]}
      submitLabel="Create project"
      pendingLabel="Creating…"
    />
  );
}