"use client";

import { useRouter } from "next/navigation";
import { updateWorkspaceAction } from "@/app/actions/data";
import { ActionForm } from "@/components/action-form";
import type { ActionResult } from "@/lib/types";

export function EditWorkspaceForm({
  workspace,
}: {
  workspace: { id: string; name: string; description: string };
}) {
  const router = useRouter();

  async function action(prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
    const result = await updateWorkspaceAction(prev, formData);
    if (result.ok) {
      router.push(`/workspaces/${workspace.id}`);
      router.refresh();
    }
    return result;
  }

  return (
    <ActionForm
      action={action}
      hidden={{ workspaceId: workspace.id }}
      fields={[
        { name: "name", label: "Workspace name", type: "text", required: true, defaultValue: workspace.name },
        { name: "description", label: "Description", type: "textarea", rows: 3, defaultValue: workspace.description },
      ]}
      submitLabel="Save changes"
      pendingLabel="Saving…"
    />
  );
}