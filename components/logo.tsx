import Link from "next/link";

export function KLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent-400 to-accent-600 font-display text-lg font-bold text-white shadow-glow">
        K
      </span>
      {!compact && (
        <span className="font-display text-lg font-semibold tracking-tight text-white">
          KAIROS
          <span className="ml-1.5 text-xs font-medium uppercase tracking-[0.25em] text-frost-400">
            workspace
          </span>
        </span>
      )}
    </Link>
  );
}
