import { Loader2, Inbox, AlertTriangle } from "lucide-react";

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="shimmer h-8 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="shimmer h-28" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="shimmer h-72 lg:col-span-2" />
        <div className="shimmer h-72" />
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/10 bg-ink-850/50 px-6 py-14 text-center">
      {icon ? <div className="text-frost-500">{icon}</div> : null}
      <h3 className="font-display text-base font-semibold text-frost-100">{title}</h3>
      <p className="max-w-sm text-sm text-frost-400">{description}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/5 px-6 py-12 text-center">
      <AlertTriangle className="h-8 w-8 text-red-400" />
      <h3 className="font-display text-base font-semibold text-frost-100">
        Something went wrong
      </h3>
      <p className="max-w-sm text-sm text-red-300/90">{message}</p>
      {onRetry ? (
        <button onClick={onRetry} className="btn-secondary mt-2">
          Try again
        </button>
      ) : null}
    </div>
  );
}
