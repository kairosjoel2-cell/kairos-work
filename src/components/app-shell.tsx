import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BrandMark, MobileNav, SidebarNav } from "@/components/nav";
import { navIcon } from "@/components/nav-items";
import { signOutAction } from "@/app/actions/auth";
import type { Profile } from "@/lib/types";

export async function AppShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .single();

  const fullName: string = profile?.full_name || user.email || "Member";
  const isAdmin = profile?.role === "admin";

  const { count: unread } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("read", false);

  const userInitial = (fullName.trim()[0] ?? "K").toUpperCase();

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-base-700/70 bg-base-900/70 backdrop-blur lg:flex">
        <div className="flex h-16 items-center border-b border-base-700/70 px-5">
          <BrandMark />
        </div>
        <div className="flex flex-1 flex-col pt-4">
          <SidebarNav unread={unread ?? 0} />
        </div>
        <div className="border-t border-base-700/70 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-base-800/60 p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent-500 to-accent-600 text-sm font-semibold text-white">
              {userInitial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink-100">{fullName}</p>
              <p className="truncate text-xs text-ink-500">{user.email}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-base-700/70 bg-base-950/80 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <MobileNav unread={unread ?? 0} userLabel={user.email ?? "Member"} />
            <div className="lg:hidden">
              <BrandMark />
            </div>
            <h2 className="hidden truncate font-display text-sm font-medium tracking-wide text-ink-400 sm:block lg:ml-2">
              {title}
            </h2>

            <div className="ml-auto flex items-center gap-2">
              {isAdmin ? (
                <Link
                  href="/admin"
                  className="btn-ghost !px-3 text-xs font-semibold text-accent-300"
                  aria-label="Admin console"
                >
                  <span className="text-accent-300">{navIcon("shield")}</span>
                  <span className="hidden sm:inline">Admin</span>
                </link>
              ) : null}

              <Link
                href="/notifications"
                className="btn-ghost relative !px-2.5"
                aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
              >
                <span className="text-ink-300">{navIcon("bell")}</span>
                {unread && unread > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">
                    {unread > 9 ? "9+" : unread}
                    </span>
                  ) : null}
              </Link>

              {/* User menu */}
              <details className="group relative">
                <summary className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full bg-gradient-to-br from-accent-500 to-accent-600 text-sm font-semibold text-white transition-transform hover:scale-105">
                  {userInitial}
                </summary>
                <div className="panel absolute right-0 top-11 z-30 w-56 overflow-hidden p-1.5 shadow-2xl">
                  <div className="px-3 py-2">
                    <p className="truncate text-sm font-medium text-ink-100">{fullName}</p>
                    <p className="truncate text-xs text-ink-500">{user.email}</p>
                  </div>
                  <hr className="my-1 border-base-700" />
                  <Link
                    href="/settings"
                    className="block rounded-lg px-3 py-2 text-sm text-ink-300 hover:bg-base-800 hover:text-white"
                  >
                    Profile settings
                  </Link>
                  <form action={signOutAction}>
                    <button
                      type="submit"
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-300 hover:bg-red-500/10"
                    >
                      Sign out
                    </button>
                  </form>
                </div>
              </details>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>

        <footer className="border-t border-base-700/70 px-6 py-4 text-center text-xs text-ink-500">
          KAIROS Workspace — built for focused teams.
        </footer>
      </div>
    </div>
  );
}
