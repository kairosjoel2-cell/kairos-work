import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Account confirmed",
};

export default function AuthConfirmedPage() {
  return (
    <div className="text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-400/10 text-emerald-300">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      </div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">Email confirmed</h1>
      <p className="mt-2 text-sm text-ink-400">
        Your account is active. You can sign in now.
      </p>
      <Link href="/login" className="btn-primary mt-6 w-full">
        Sign in
      </Link>
    </div>
  );
}
