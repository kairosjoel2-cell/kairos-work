"use client";

import { useRef, useState } from "react";
import { Camera, KeyRound, Save } from "lucide-react";
import { useToast } from "@/components/toast";
import { profileUpdateSchema, updatePasswordSchema, formatZodError } from "@/lib/validations";
import type { Profile } from "@/lib/types";

export function SettingsClient({
  profile: initialProfile,
  email,
}: {
  profile: Profile;
  email: string;
}) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(initialProfile.full_name ?? "");
  const [bio, setBio] = useState(initialProfile.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState(initialProfile.avatar_url);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [currentRoute, setCurrentRoute] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileError(null);

    const parsed = profileUpdateSchema.safeParse({ fullName, bio });
    if (!parsed.success) {
      setProfileError(formatZodError(parsed.error));
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setProfileError(json.error ?? "Failed to save profile");
        return;
      }
      toast("Profile updated", "success");
    } catch {
      setProfileError("Network error. Please try again.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function uploadAvatar(file: File) {
    const form = new FormData();
    form.append("avatar", file);
    try {
      const res = await fetch("/api/profile", { method: "PATCH", body: form });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error ?? "Failed to upload avatar", "error");
        return;
      }
      setAvatarUrl(json.avatarUrl);
      toast("Avatar updated", "success");
    } catch {
      toast("Network error during upload", "error");
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError(null);

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match");
      return;
    }

    const parsed = updatePasswordSchema.safeParse({ password: newPassword });
    if (!parsed.success) {
      setPasswordError(formatZodError(parsed.error));
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: parsed.data.password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPasswordError(json.error ?? "Failed to change password");
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setCurrentRoute("");
      toast("Password changed", "success");
    } catch {
      setPasswordError("Network error. Please try again.");
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="animate-fade-up">
        <h1 className="font-display text-2xl font-bold text-white">Settings</h1>
        <p className="muted mt-1">Manage your profile and account security.</p>
      </div>

      {/* Profile */}
      <section className="card p-6 animate-fade-up">
        <h2 className="section-title">Profile</h2>

        <div className="mt-5 flex items-center gap-4">
          <div className="relative">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="Avatar" className="h-16 w-16 rounded-full object-cover" />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-500/20 font-display text-xl font-bold text-accent-300">
                {(fullName || email).slice(0, 2).toUpperCase()}
              </span>
            )}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 rounded-full border border-ink-850 bg-accent-500 p-1.5 text-white shadow-glow transition-colors hover:bg-accent-400"
              aria-label="Upload avatar"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadAvatar(file);
                e.target.value = "";
              }}
            />
          </div>
          <div>
            <p className="text-sm font-medium text-frost-100">{fullName || "Your name"}</p>
            <p className="text-xs text-frost-500">{email}</p>
            {initialProfile.role === "admin" ? (
              <span className="badge mt-1 bg-accent-500/15 text-accent-300">Administrator</span>
            ) : null}
          </div>
        </div>

        <form onSubmit={saveProfile} className="mt-6 space-y-4">
          <div>
            <label htmlFor="settings-name" className="label">Full name</label>
            <input
              id="settings-name"
              className="input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              maxLength={80}
              required
            />
          </div>
          <div>
            <label htmlFor="settings-bio" className="label">Bio</label>
            <textarea
              id="settings-bio"
              className="input min-h-20 resize-y"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={280}
              placeholder="A short introduction…"
            />
          </div>
          {profileError ? <p className="text-sm text-red-400">{profileError}</p> : null}
          <button type="submit" disabled={savingProfile} className="btn-primary">
            <Save className="h-4 w-4" />
            {savingProfile ? "Saving…" : "Save profile"}
          </button>
        </form>
      </section>

      {/* Security */}
      <section className="card p-6 animate-fade-up">
        <h2 className="section-title">Change password</h2>
        <form onSubmit={changePassword} className="mt-5 space-y-4">
          <div>
            <label htmlFor="new-password" className="label">New password</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              className="input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="confirm-password" className="label">Confirm new password</label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              className="input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
          {passwordError ? <p className="text-sm text-red-400">{passwordError}</p> : null}
          <button type="submit" disabled={savingPassword} className="btn-primary">
            <KeyRound className="h-4 w-4" />
            {savingPassword ? "Updating…" : "Update password"}
          </button>
        </form>
      </section>
    </div>
  );
}