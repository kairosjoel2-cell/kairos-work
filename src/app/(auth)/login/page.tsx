import type { Metadata } from "next";
import Link from "next/link";
import { loginAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({
  searchParams,
}: {
  searchParams?: { next?: string };
}) {
  const next = typeof searchParams?.next === "string" ? searchParams.next : undefined;

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mb-6 mt-1.5 text-sm text-ink-400">
        Sign in to your KAIROS Workspace.
      </p>

      <ActionForm
        action={loginAction}
        fields={[
          { name: "email", label: "Email", type: "email", required: true, placeholder: "you@studio.com", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", required: true, placeholder: "••••••••", autoComplete: "current-password" },
        ]}
        submitLabel="Sign in"
        pendingLabel="Signing in…"
        submitClassName="btn-primary w-full"
      />

      <div className="mt-6 flex flex-col gap-2 text-center text-sm">
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="text-accent-300 hover:text-accent-400">
          Create an account
        </Link>
        <Link href="/forgot-password" className="text-ink-400 hover:text-ink-300">
          Forgot your password?
        </Link>
      </div>
    </div>
  );
}
