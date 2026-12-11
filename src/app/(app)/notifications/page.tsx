import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { EmptyState, PageHeader, formatDate } from "@/components/ui";
import { markNotificationReadAction, markAllNotificationsReadAction } from "@/app/actions/data";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

interface NotificationRow {
  id: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  created_at: string;
}

export default async function NotificationsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("notifications")
    .select("id, title, body, link, read, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const notifications = (data ?? []) as NotificationRow[];
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <AppShell title="Notifications">
      <PageHeader
        title="Notifications"
        subtitle="Assignments, updates and deadline reminders."
        actions={
          unreadCount > 0 ? (
            <form action={markAllNotificationsReadAction}>
              <button type="submit" className="btn-ghost">Mark all read</button>
            </form>
          ) : undefined
        }
      />

      {error ? (
        <div className="panel border-red-500/30 p-6 text-sm text-red-300">
          Could not load notifications. Please refresh the page.
        </div>
      ) : null}

      {notifications.length ? (
        <ul className="space-y-3">
          {notifications.map((n) => (
            <li
              key={n.id}
              className={`panel flex items-start justify-between gap-4 p-4 ${
                n.read ? "" : "border-accent-500/40"
              }`}
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink-100">
                  {!n.read ? <span className="mr-2 inline-block h-2 w-2 rounded-full bg-accent-400 align-middle" /> : null}
                  {n.title}
                </p>
                <p className="mt-1 text-sm text-ink-400">{n.body}</p>
                <p className="mt-1.5 text-xs text-ink-500">{formatDate(n.created_at)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {n.link ? (
                  <Link
                    href={n.link}
                    className="btn-ghost !px-2.5 !py-1.5 text-xs"
                  >
                    Open
                  </Link>
                ) : null}
                {!n.read ? (
                  <form action={markNotificationReadAction}>
                    <input type="hidden" name="notificationId" value={n.id} />
                    <button type="submit" className="btn-ghost !px-2.5 !py-1.5 text-xs">
                      Mark read
                    </button>
                  </form>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="All caught up"
          description="Task assignments and deadline reminders will appear here."
        />
      )}
    </AppShell>
  );
}
