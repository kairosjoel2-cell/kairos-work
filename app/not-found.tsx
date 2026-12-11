import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-ink-950 px-6 text-center">
      <p className="font-display text-7xl font-bold text-accent-400">404</p>
      <div>
        <h1 className="font-display text-2xl font-semibold text-frost-100">
          Page not found
        </h1>
        <p className="muted mt-2">
          The page you are looking for does not exist or has been moved.
        </p>
      </div>
      <Link href="/" className="btn-primary">
        Back to home
      </Link>
    </div>
  );
}
