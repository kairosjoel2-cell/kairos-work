import type { Metadata } from "next";
import Link from "next/link";
import { registerAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage({
  searchParams,
}: {
  searchParams?: { state?: string; next?: string };
}) {
  const checkEmail = searchParams?.state === "check-email";
  const next = typeof searchParams?.next === "string" ? searchParams.next : undefined;

  if (checkEmail) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-accent-400/30 bg-accent-400/10 text-accent-300">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="3" y="5" width="18" height="14" rx="3" />
            <path d="m4 7 8 6 8-6" />
          </svg>
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Check your inbox</h1>
        <p className="mt-2 text-sm text-ink-400">
          We sent a confirmation link to your email. Click it to activate your account, then sign in.
        </p>
        <Link href="/login" className="btn-ghost mt-6 w-full">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">Create your workspace</h1>
      <p className="mb-6 mt-1.5 text-sm text-ink-400">
        Start organizing projects and tasks in minutes.
      </p>

      <ActionForm
        action={registerAction}
        fields={[
          { name: "fullName", label: "Full name", type: "text", required: true, placeholder: "Ada Lovelace", autoComplete: "name" },
          { name: "email", label: "Email", type: "email", required: true, placeholder: "you@studio.com", autoComplete: "email" },
          {
            name: "password",
            label: "Password",
            type: "password",
            required: true,
            placeholder: "Min. 8 characters",
            autoComplete: "new-password",
          },
        ]}
        submitLabel="Create account"
        pendingLabel="Creating account…"
        submitClassName="btn-primary w-full"
      />
      <p className="mt-3 text-xs text-ink-500">
        Password must be at least 8 characters and include a letter and a number.
      </p>

      <div className="mt-6 text-center text-sm">
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="text-accent-300 hover:text-accent-400">
          Already have an account? Sign in
        </Link>
      </div>
    </div>
  );
}
