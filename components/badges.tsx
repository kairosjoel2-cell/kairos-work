import { PROJECT_STATUS_LABELS, TASK_PRIORITY_LABELS, type ProjectStatus, type TaskPriority } from "@/lib/types";

const STATUS_STYLES: Record<ProjectStatus, string> = {
  planning: "bg-frost-500/15 text-frost-300",
  active: "bg-accent-500/15 text-accent-300",
  review: "bg-amber-500/15 text-amber-300",
  completed: "bg-emerald-500/15 text-emerald-300",
  archived: "bg-white/[0.06] text-frost-400",
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  low: "bg-frost-500/15 text-frost-300",
  medium: "bg-accent-500/15 text-accent-300",
  high: "bg-orange-500/15 text-orange-300",
  urgent: "bg-red-500/15 text-red-300",
};

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <span className={`badge ${STATUS_STYLES[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {PROJECT_STATUS_LABELS[status]}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span className={`badge ${PRIORITY_STYLES[priority]}`}>
      {TASK_PRIORITY_LABELS[priority]}
    </span>
  );
}

export function DeadlineBadge({
  tone,
  children,
}: {
  tone: "danger" | "warn" | "ok" | "muted";
  children: React.ReactNode;
}) {
  const styles = {
    danger: "bg-red-500/15 text-red-300",
    warn: "bg-amber-500/15 text-amber-300",
    ok: "bg-emerald-500/15 text-emerald-300",
    muted: "bg-white/[0.06] text-frost-400",
  } as const;

  return <span className={`badge ${styles[tone]}`}>{children}</span>;
}