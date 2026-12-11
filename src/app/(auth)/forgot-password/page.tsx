import type { Metadata } from "next";
import Link from "next/link";
import { forgotPasswordAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";

export const metadata: Metadata = { title: "Password recovery" };

export default function ForgotPasswordPage() {
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">Reset your password</h1>
      <p className="mb-6 mt-1.5 text-sm text-ink-400">
        Enter your account email and we&apos;ll send you a secure reset link.
      </p>

      <ActionForm
        action={forgotPasswordAction}
        fields={[
          { name: "email", label: "Email", type: "email", required: true, placeholder: "you@studio.com", autoComplete: "email" },
        ]}
        submitLabel="Send reset link"
        pendingLabel="Sending…"
        submitClassName="btn-primary w-full"
      />

      <div className="mt-6 text-center text-sm">
        <Link href="/login" className="text-ink-400 hover:text-ink-300">
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
