import { Shield, Zap, Users, Layers } from "lucide-react";
import Link from "next/link";
import { KLogo } from "@/components/logo";
import { AuthCard } from "@/components/auth-card";

const FEATURES = [
  {
    icon: Layers,
    title: "Projects & Tasks",
    text: "Plan, track and ship work with deadlines, priorities and progress.",
  },
  {
    icon: Users,
    title: "Team Workspaces",
    text: "Invite your team, assign roles and collaborate in shared spaces.",
  },
  {
    icon: Zap,
    title: "Productivity Insights",
    text: "Analytics on completion rates, activity and momentum over time.",
  },
  {
    icon: Shield,
    title: "Enterprise Security",
    text: "Row Level Security, role-based access and server-side auth checks.",
  },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <KLogo />
        <nav className="hidden items-center gap-8 text-sm text-frost-300 md:flex">
          <a href="#features" className="transition-colors hover:text-frost-100">
            Features
          </a>
          <a href="#philosophy" className="transition-colors hover:text-frost-100">
            Philosophy
          </a>
        </nav>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-xl px-4 py-2 text-sm text-frost-200 transition-colors hover:text-frost-100"
          >
            Sign in
          </Link>
          <Link href="/register" className="btn-primary">
            Get started
          </Link>
        </div>
      </header>

      <section className="relative mx-auto max-w-6xl px-6 pb-20 pt-16 text-center md:pt-28">
        <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[500px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-500/10 blur-[120px]" />
        <div className="animate-fade-up">
          <span className="badge mx-auto border border-accent-500/30 bg-accent-500/10 text-accent-300">
            The workspace for serious builders
          </span>
        </div>
        <h1 className="mx-auto mt-6 max-w-3xl font-display text-4xl font-bold leading-[1.1] tracking-tight text-white animate-fade-up md:text-6xl">
          Where time meets{" "}
          <span className="bg-gradient-to-r from-accent-300 to-accent-500 bg-clip-text text-transparent">
            momentum
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-base text-frost-300 animate-fade-up md:text-lg">
          KAIROS Workspace is a premium home for your projects, tasks and team.
          Built for individuals, creators, developers and small teams who move fast.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 animate-fade-up sm:flex-row">
          <Link href="/register" className="btn-primary w-full sm:w-auto">
            Create your workspace
          </Link>
          <Link href="/login" className="btn-secondary w-full sm:w-auto">
            Sign in
          </Link>
        </div>

        <div className="mx-auto mt-16 max-w-4xl animate-fade-up">
          <div className="card overflow-hidden p-2">
            <div className="rounded-xl bg-ink-900 p-6 text-left md:p-8">
              <div className="flex items-center justify-between border-b border-white/5 pb-4">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-red-400/70" />
                  <span className="h-3 w-3 rounded-full bg-amber-400/70" />
                  <span className="h-3 w-3 rounded-full bg-emerald-400/70" />
                </div>
                <span className="text-xs tracking-widest text-frost-500 uppercase">
                  dashboard preview
                </span>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
                {["Projects", "Tasks done", "On track", "Team"].map((label, i) => (
                  <div key={label} className="rounded-xl border border-white/5 bg-ink-800 p-4">
                    <p className="text-xs text-frost-500">{label}</p>
                    <div className="mt-2 h-7 w-16 rounded bg-gradient-to-r from-accent-500/40 to-accent-300/20" />
                  </div>
                ))}
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-white/5 bg-ink-800 p-4 md:col-span-2">
                  <div className="shimmer h-4 w-32" />
                  <div className="mt-4 space-y-3">
                    <div className="shimmer h-10" />
                    <div className="shimmer h-10 w-3/4" />
                  </div>
                </div>
                <div className="rounded-xl border border-white/5 bg-ink-800 p-4">
                  <div className="shimmer h-4 w-24" />
                  <div className="mt-4 h-28 rounded-lg bg-gradient-to-t from-accent-500/20 to-transparent" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center font-display text-3xl font-bold tracking-tight text-white">
          Everything you need. Nothing you don&apos;t.
        </h2>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="card group p-6 transition-all duration-300 hover:border-accent-500/30 hover:shadow-glow"
            >
              <feature.icon className="h-8 w-8 text-accent-400 transition-transform duration-300 group-hover:scale-110" />
              <h3 className="mt-4 font-display text-base font-semibold text-frost-100">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-frost-400">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="philosophy" className="mx-auto max-w-6xl px-6 py-20">
        <div className="card flex flex-col items-center gap-8 p-10 text-center md:flex-row md:text-left">
          <div className="flex-1">
            <h2 className="font-display text-3xl font-bold tracking-tight text-white">
              KAIROS — the opportune moment
            </h2>
            <p className="mt-4 leading-relaxed text-frost-300">
              In Greek, kairos is the perfect, fleeting moment for action. Your
              workspace should make every moment count: one calm place for projects,
              tasks, files and the people you build with.
            </p>
          </div>
          <div className="flex-1">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-white/5 bg-ink-800 p-5">
                <p className="font-display text-2xl font-bold text-accent-300">RLS</p>
                <p className="mt-1 text-xs text-frost-400">Row-level security on every table</p>
              </div>
              <div className="rounded-xl border border-white/5 bg-ink-800 p-5">
                <p className="font-display text-2xl font-bold text-accent-300">SSR</p>
                <p className="mt-1 text-xs text-frost-400">Server-side session checks</p>
              </div>
              <div className="rounded-xl border border-white/5 bg-ink-800 p-5">
                <p className="font-display text-2xl font-bold text-accent-300">RBAC</p>
                <p className="mt-1 text-xs text-frost-400">Four workspace roles</p>
              </div>
              <div className="rounded-xl border border-white/5 bg-ink-800 p-5">
                <p className="font-display text-2xl font-bold text-accent-300">100%</p>
                <p className="mt-1 text-xs text-frost-400">Validated, typed input</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <AuthCard />
      </section>

      <footer className="border-t border-white/5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 text-sm text-frost-500 sm:flex-row">
          <span>© {new Date().getFullYear()} KAIROS Workspace</span>
          <span>Built with Next.js · Supabase · Tailwind</span>
        </div>
      </footer>
    </div>
  );
}
