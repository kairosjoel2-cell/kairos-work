import { Suspense } from "react";
import { requireSession } from "@/lib/session";
import { PageSkeleton } from "@/components/states";
import { TasksClient } from "./tasks-client";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  await requireSession();
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TasksClient />
    </Suspense>
  );
}