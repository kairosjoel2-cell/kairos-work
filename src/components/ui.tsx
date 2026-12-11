import Link from "next/link";
import type {
  ProjectStatus,
  TaskPriority,
  TaskStatus,
  MemberRole,
} from "@/lib/types";
import {
  PROJECT_STATUS_LABELS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  ROLE_LABELS,
} from "@/lib/types";

/* ── Status badges ─────────────────────────────────────────────────────────── */

const PROJECT_STATUS_STYLES: Record<ProjectStatus, string> = {
  planning: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  active: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  on_hold: "border-orange-400/30 bg-orange-400/10 text-orange-300",
  completed: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  archived: "border-base-600 bg-base-700/50 text-ink-400",
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  low: "border-base-600 bg-base-700/50 text-ink-400",
  medium: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  high: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  urgent: "border-red-400/30 bg-red-400/10 text-red-300",
};

const TASK_STATUS_STYLES: Record<TaskStatus, string> = {
  todo: "border-base-600 bg-base-700/50 text-ink-400",
  in_progress: "border-accent-400/30 bg-accent-400/10 text-accent-300",
  review: "border-violet-400/30 bg-violet-400/10 text-violet-300",
  done: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
};

const ROLE_STYLES: Record<MemberRole, string> = {
  owner: "border-accent-400/30 bg-accent-400/10 text-accent-300",
  admin: "border-violet-400/30 bg-violet-400/10 text-violet-300",
  member: "border-base-600 bg-base-700/50 text-ink-400",
  viewer: "border-base-600 bg-base-700/50 text-ink-500",
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <span className={`badge ${PROJECT_STATUS_STYLES[status]}`}>
      {PROJECT_STATUS_LABELS[status]}
    </span>
  );
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span className={`badge ${TASK_STATUS_STYLES[status]}`}>
      {TASK_STATUS_LABELS[status]}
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

export function RoleBadge({ role }: { role: MemberRole }) {
  return (
    <span className={`badge ${ROLE_STYLES[role]}`}>{ROLE_LABELS[role]}</span>
  );
}

/* ── Progress bar ──────────────────────────────────────────────────────────── */

export function Progress({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-base-700"
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-accent-600 to-accent-400 transition-all duration-500"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

/* ── Empty / error states ──────────────────────────────────────────────────── */

export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="panel flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-base-600 bg-base-800 text-ink-400">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="3" y="3" width="18" height="18" rx="4" />
          <path d="M9 12h6M12 9v6" />
        </svg>
      </div>
      <h3 className="font-display text-lg font-semibold text-ink-100">{title}</h3>
      <p className="max-w-sm text-sm text-ink-400">{description}</p>
      {actionHref && actionLabel ? (
        <Link href={actionHref} className="btn-primary mt-2">
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}

export function ErrorState({ title = "Something went wrong", description }: { title?: string; description: string }) {
  return (
    <div className="panel flex flex-col items-center gap-2 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 text-red-300">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v5M12 16.5v.01" />
        </svg>
      </div>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      <p className="max-w-sm text-sm text-ink-400">{description}</p>
    </div>
  );
}

/* ── Page header ───────────────────────────────────────────────────────────── */

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink-100 sm:text-3xl">
          {title}
        </h1>
        {subtitle ? <p className="mt-1.5 max-w-2xl text-sm text-ink-400">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}

/* ── Stat card ─────────────────────────────────────────────────────────────── */

export function StatCard({
  label,
  value,
  hint,
  accent = false,
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div className={`panel panel-hover relative overflow-hidden p-5 ${accent ? "border-accent-500/30" : ""}`}>
      {accent ? (
        <div className="glow-orb -right-10 -top-16 h-36 w-36 bg-accent-500/25" />
      ) : null}
      <p className="text-xs font-medium uppercase tracking-wider text-ink-500">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink-100">{value}</p>
      {hint ? <p className="mt-1 text-xs text-ink-500">{hint}</p> : null}
    </div>
  );
}

/* ── Date formatting ───────────────────────────────────────────────────────── */

export function formatDate(value: string | null | undefined): string {
  if (!value) return "No date";
  const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
