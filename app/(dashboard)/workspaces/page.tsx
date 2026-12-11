import { Suspense } from "react";
import { requireSession } from "@/lib/session";
import { PageSkeleton } from "@/components/states";
import { WorkspacesClient } from "./workspaces-client";

export const dynamic = "force-dynamic";

export default async function WorkspacesPage() {
  await requireSession();
  return (
    <Suspense fallback={<PageSkeleton />}>
      <WorkspacesClient />
    </Suspense>
  );
}