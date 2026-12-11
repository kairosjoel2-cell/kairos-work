"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NAV_ITEMS, navIcon } from "@/components/nav-items";

function isActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(href + "/");
}

export function BrandMark() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-accent-500 to-accent-600 font-display text-sm font-bold text-white shadow-[0_0_18px_rgba(59,118,246,0.45)]">
        K
      </span>
      <span className="font-display text-[15px] font-semibold tracking-[0.18em] text-ink-100">
        KAIROS
      </span>
    </Link>
  );
}

export function SidebarNav({ unread }: { unread: number }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary" className="flex flex-1 flex-col gap-1 px-3">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
              active
                ? "bg-accent-500/12 text-white"
                : "text-ink-400 hover:bg-base-800 hover:text-ink-100"
            }`}
          >
            {active ? (
              <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-accent-400" />
            ) : null}
            <span className={active ? "text-accent-300" : "text-ink-500 group-hover:text-ink-300"}>
              {navIcon(item.icon)}
            </span>
            {item.label}
            {item.href === "/notifications" && unread > 0 ? (
              <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-500 px-1.5 text-[11px] font-semibold text-white">
                {unread > 99 ? "99+" : unread}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNav({ unread, userLabel }: { unread: number; userLabel: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close the drawer on navigation.
  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        aria-label="Open navigation"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="btn-ghost !px-2.5 lg:hidden"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={close}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <div className="absolute left-0 top-0 flex h-full w-72 max-w-[85vw] flex-col border-r border-base-700 bg-base-900 p-4 shadow-2xl animate-fade-in">
            <div className="mb-6 flex items-center justify-between">
              <BrandMark />
              <button
                type="button"
                aria-label="Close navigation"
                onClick={close}
                className="rounded-lg p-1.5 text-ink-400 hover:bg-base-800 hover:text-white"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            <nav aria-label="Primary mobile" className="flex flex-1 flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      active ? "bg-accent-500/12 text-white" : "text-ink-400 hover:bg-base-800 hover:text-ink-100"
                    }`}
                  >
                    <span className={active ? "text-accent-300" : "text-ink-500"}>
                      {navIcon(item.icon)}
                    </span>
                    {item.label}
                    {item.href === "/notifications" && unread > 0 ? (
                      <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-500 px-1.5 text-[11px] font-semibold text-white">
                        {unread > 99 ? "99+" : unread}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>

            <p className="mt-4 truncate border-t border-base-700 px-3 pt-4 text-xs text-ink-500">
              Signed in as <span className="text-ink-300">{userLabel}</span>
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}