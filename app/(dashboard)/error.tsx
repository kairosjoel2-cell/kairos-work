"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-red-500/20 bg-red-500/5 px-6 py-16 text-center">
      <h2 className="font-display text-lg font-semibold text-frost-100">
        Something went wrong
      </h2>
      <p className="max-w-md text-sm text-red-300/90">
        An unexpected error occurred while loading this page.
      </p>
      <div className="mt-2 flex gap-2">
        <button onClick={reset} className="btn-secondary">
          Try again
        </button>
        <Link href="/dashboard" className="btn-primary">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}