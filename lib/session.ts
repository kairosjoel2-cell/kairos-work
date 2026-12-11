import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

/**
 * Returns the authenticated user + profile, or null when signed out.
 * Result is cached per request.
 */
export const getSession = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return {
    user,
    profile: (profile ?? null) as Profile | null,
  };
});

/**
 * Server-side guard: redirects to /login when not authenticated.
 */
export async function requireSession() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

/**
 * Server-side guard: redirects non-admins away from admin pages.
 */
export async function requireAdmin() {
  const session = await requireSession();
  if (session.profile?.role !== "admin") {
    redirect("/dashboard");
  }
  return session;
}
