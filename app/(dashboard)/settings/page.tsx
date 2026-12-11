import { requireSession } from "@/lib/session";
import { SettingsClient } from "./settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { profile, user } = await requireSession();

  return <SettingsClient profile={profile!} email={user.email ?? ""} />;
}