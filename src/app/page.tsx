import type { Metadata } from "next";
import { BrandMark } from "@/components/nav";
import Link from "next/link";

export const metadata: Metadata = {
  title: "KAIROS Workspace — Premium productivity environment",
  description:
    "A premium digital workspace for individuals, creators, developers and small teams to manage projects, tasks and productivity.",
};

const FEATURES = [
  {
    title: "Projects with real progress",
    body: "Track status from planning to shipped. Progress reflects actual completed tasks — not vanity metrics.",
  },
  {
    title: "Tasks that stay honest",
    body: "Priorities, due dates, assignees and filters. Deadline reminders before work slips.",
  },
  {
    title: "Team workspaces",
    body: "Invite collaborators with owner, admin, member and viewer roles enforced in the database.",
  },
  {
    title: "Security by default",
    body: "Row Level Security on every table. Your data is visible only to your workspace.",
  },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="glow-orb left-[-160px] top-[-140px] h-[30rem] w-[30rem] bg-accent-600/25" />
      <div className="glow-orb right-[-180px] top-[30%] h-[34rem] w-[34rem] bg-indigo-600/15" />
      <div className="glow-orb bottom-[-200px] left-[30%] h-[26rem] w-[26rem] bg-accent-500/10" />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <BrandMark />
        <div className="flex items-center gap-3">
          <Link href="/login" className="btn-ghost">Sign in</Link>
          <Link href="/register" className="btn-primary">Get started</Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <section className="pt-16 text-center sm:pt-24">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-accent-500/30 bg-accent-500/10 px-3.5 py-1.5 text-xs font-medium text-accent-300">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-400" />
            Now with team workspaces
          </p>
          <h1 className="mx-auto max-w-3xl font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-6xl">
            Where focused teams
            <span className="bg-gradient-to-r from-accent-300 via-accent-400 to-indigo-400 bg-clip-text text-transparent">
              {" "}do their best work
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base text-ink-400 sm:text-lg">
            KAIROS Workspace brings your projects, tasks and teammates into one
            cinematic, keyboard-friendly environment.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/register" className="btn-primary px-7 py-3 text-base">
              Create your workspace
            </Link>
            <Link href="/login" className="btn-ghost px-7 py-3 text-base">
              Sign in
            </Link>
          </div>
        </section>

        <section className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <div
              key={f.title}
              className="panel panel-hover p-6 animate-fade-up"
              style={{ animationDelay: `${120 + i * 70}ms` }}
            >
              <h2 className="font-display text-base font-semibold text-ink-100">{f.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-400">{f.body}</p>
            </div>
          ))}
        </section>

        <section className="panel mt-16 flex flex-col items-center gap-4 p-10 text-center">
          <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            Ready to enter your workspace?
          </h2>
          <p className="max-w-md text-sm text-ink-400">
            Free to start. Set up your first project in under a minute.
          </p>
          <Link href="/register" className="btn-primary px-7 py-3 text-base">
            Get started free
          </Link>
        </section>
      </main>

      <footer className="relative z-10 border-t border-base-700/70 py-6 text-center text-xs text-ink-500">
        © {new Date().getFullYear()} KAIROS Workspace
      </footer>
    </div>
  );
}
