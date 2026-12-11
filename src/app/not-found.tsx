import Link from "next/link";
import { BrandMark } from "@/components/nav";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      <div className="glow-orb left-1/2 top-1/3 h-96 w-96 -translate-x-1/2 bg-accent-600/20" />
      <div className="relative z-10 text-center">
        <BrandMark />
        <p className="mt-10 font-display text-7xl font-semibold tracking-tight text-ink-100">404</p>
        <h1 className="mt-2 font-display text-xl font-semibold text-ink-100">Page not found</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-ink-400">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link href="/dashboard" className="btn-primary mt-8">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
