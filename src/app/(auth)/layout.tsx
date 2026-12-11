import { BrandMark } from "@/components/nav";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="glow-orb left-[-120px] top-[-120px] h-96 w-96 bg-accent-600/30" />
      <div className="glow-orb bottom-[-160px] right-[-100px] h-[28rem] w-[28rem] bg-indigo-600/20" />

      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-4 text-center animate-fade-up">
          <BrandMark />
          <p className="text-sm text-ink-400">
            Your projects, tasks and team — in one focused space.
          </p>
        </div>

        <div className="panel p-6 sm:p-8 animate-fade-up" style={{ animationDelay: "90ms" }}>
          {children}
        </div>

        <p className="mt-6 text-center text-xs text-ink-500">
          By continuing you agree to use KAIROS responsibly. Built for focused teams.
        </p>
      </div>
    </div>
  );
}
