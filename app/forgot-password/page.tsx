"use client";

import Link from "next/link";
import { useState } from "react";
import { KLogo } from "@/components/logo";
import { resetPasswordRequestSchema, formatZodError } from "@/lib/validations";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = resetPasswordRequestSchema.safeParse({ email });
    if (!parsed.success) {
      setError(formatZodError(parsed.error));
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to send reset email");
        return;
      }
      setSent(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950 px-4 py-12">
      <div className="card w-full max-w-md p-8 animate-fade-up">
        <div className="mb-8 flex justify-center">
          <KLogo compact />
        </div>

        {sent ? (
          <div className="text-center">
            <h1 className="font-display text-2xl font-semibold text-white">
              Check your inbox
            </h1>
            <p className="muted mt-3">
              If an account exists for <span className="text-frost-200">{email}</span>, a
              password reset link has been sent.
            </p>
            <Link href="/login" className="btn-secondary mt-8 w-full">
              Back to sign in
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-center font-display text-2xl font-semibold text-white">
              Reset your password
            </h1>
            <p className="mt-2 text-center text-sm text-frost-400">
              Enter your account email and we&apos;ll send a recovery link.
            </p>
            <form onSubmit={handleSubmit} className="mt-8 space-y-4">
              <div>
                <label htmlFor="forgot-email" className="label">
                  Email
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="input"
                />
              </div>
              {error ? (
                <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  {error}
                </p>
              ) : null}
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? "Sending…" : "Send reset link"}
              </button>
            </form>
            <p className="mt-6 text-center text-sm text-frost-400">
              Remembered it?{" "}
              <Link
                href="/login"
                className="text-accent-300 transition-colors hover:text-accent-200"
              >
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}