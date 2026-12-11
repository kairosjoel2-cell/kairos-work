"use client";

import { useRouter } from "next/navigation";
import { Bell, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import type { AppNotification } from "@/lib/types";
import { relativeTime } from "@/lib/utils";

export function Topbar({ profile }: { profile: { full_name: string | null; email: string; avatar_url: string | null } }) {
  const router = useRouter();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const res = await fetch("/api/notifications");
        if (!res.ok) return;
        const json = await res.json();
        if (active) {
          setNotifications(json.notifications ?? []);
          setUnread(json.unreadCount ?? 0);
        }
      } catch {
        // silent fail: notifications are non-critical
      }
    }

    load();
    const interval = setInterval(load, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  async function markAllRead() {
    await fetch("/api/notifications", { method: "PATCH" });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnread(0);
  }

  async function handleSignOut() {
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-ink-950/80 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-3 pl-14 pr-4 sm:pl-6 sm:pr-6 lg:pl-8">
        <div className="lg:hidden" />

        <div className="ml-auto flex items-center gap-2">
          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => {
                setOpen((v) => !v);
                setMenuOpen(false);
              }}
              className="relative rounded-xl border border-white/[0.08] bg-white/[0.04] p-2.5 text-frost-200 transition-colors hover:border-white/20 hover:text-frost-100"
              aria-label="Notifications"
            >
              <Bell className="h-4.5 w-4.5 h-4 w-4" />
              {unread > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>

            {open && (
              <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-white/10 bg-ink-800 shadow-card animate-fade-in sm:w-96">
                <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
                  <span className="font-display text-sm font-semibold text-frost-100">
                    Notifications
                  </span>
                  {unread > 0 && (
                    <button
                      onClick={markAllRead}
                      className="text-xs text-accent-300 transition-colors hover:text-accent-200"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-8 text-center text-sm text-frost-500">
                      No notifications yet
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`border-b border-white/[0.04] px-4 py-3 transition-colors hover:bg-white/[0.03] ${
                          !n.read ? "bg-accent-500/[0.06]" : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className={`text-sm ${n.read ? "text-frost-300" : "font-medium text-frost-100"}`}>
                            {n.title}
                          </p>
                          <span className="shrink-0 text-[11px] text-frost-500">
                            {relativeTime(n.created_at)}
                          </span>
                        </div>
                        {n.body ? (
                          <p className="mt-0.5 line-clamp-2 text-xs text-frost-400">{n.body}</p>
                        ) : null}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User menu */}
          <div className="relative">
            <button
              onClick={() => {
                setMenuOpen((v) => !v);
                setOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] p-1.5 pr-3 transition-colors hover:border-white/20"
            >
              {profile.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatar_url}
                  alt=""
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-500/25 font-display text-xs font-bold text-accent-300">
                  {(profile.full_name ?? profile.email).slice(0, 2).toUpperCase()}
                </span>
              )}
              <span className="hidden max-w-[140px] truncate text-sm text-frost-200 sm:block">
                {profile.full_name ?? profile.email}
              </span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-white/10 bg-ink-800 shadow-card animate-fade-in">
                <div className="border-b border-white/[0.06] px-4 py-3">
                  <p className="truncate text-sm font-medium text-frost-100">
                    {profile.full_name ?? "Account"}
                  </p>
                  <p className="truncate text-xs text-frost-500">{profile.email}</p>
                </div>
                <button
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-2 px-4 py-3 text-sm text-red-300 transition-colors hover:bg-red-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}