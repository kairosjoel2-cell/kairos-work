import { Suspense } from "react";
import { requireSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { PageSkeleton } from "@/components/states";
import { ProjectsClient } from "./projects-client";

export const dynamic = "force-dynamic";

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const params = await searchParams;
  await requireSession();

  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProjectsClient openNew={params.new === "1"} />
    </Suspense>
  );
}