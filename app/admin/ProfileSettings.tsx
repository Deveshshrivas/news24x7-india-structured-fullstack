"use client";

import { FormEvent, useState } from "react";
type AdminLanguage = "hi" | "en";

export default function ProfileSettings({
  language,
  notify,
  localize,
  user
}: {
  language: AdminLanguage;
  notify: (msg: string) => void;
  localize: (lang: AdminLanguage, hi: string, en: string) => string;
  user: { name: string; email: string };
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function updateProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const form = e.currentTarget;
    const f = new FormData(form);
    const body: Record<string, string> = {};
    if (f.get("name")) body.name = String(f.get("name"));
    if (f.get("email")) body.email = String(f.get("email"));
    if (f.get("password")) body.password = String(f.get("password"));
    if (f.get("currentPassword")) body.currentPassword = String(f.get("currentPassword"));

    try {
      const res = await fetch("/api/backend/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        notify(localize(language, "प्रोफाइल अपडेट हो गई", "Profile updated successfully"));
        for (const name of ["password", "currentPassword"]) {
          const input = form.elements.namedItem(name);
          if (input instanceof HTMLInputElement) input.value = "";
        }
      } else {
        const data = await res.json();
        setError(data.detail || "Failed to update profile");
      }
    } catch (err) {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="editorForm settingsForm" onSubmit={updateProfile}>
      <h3>{localize(language, "आपकी प्रोफाइल", "Your Profile")}</h3>
      <label>
        {localize(language, "नाम", "Name")}
        <input name="name" defaultValue={user.name} required minLength={2} />
      </label>
      <label>
        {localize(language, "ईमेल", "Email")}
        <input name="email" type="email" defaultValue={user.email} required />
      </label>
      <label>
        {localize(language, "ईमेल या पासवर्ड बदलने के लिए वर्तमान पासवर्ड", "Current password for email or password changes")}
        <input name="currentPassword" type="password" autoComplete="current-password" />
      </label>
      <label>
        {localize(language, "नया पासवर्ड (अगर बदलना हो)", "New Password (Optional)")}
        <input name="password" type="password" minLength={8} autoComplete="new-password" placeholder={localize(language, "नया पासवर्ड दर्ज करें", "Enter new password")} />
      </label>
      {error && <div className="teamError" role="alert">{error}</div>}
      <button className="primary" disabled={loading}>
        {loading ? localize(language, "सेव हो रहा है...", "Saving...") : localize(language, "प्रोफाइल सेव करें", "Save Profile")}
      </button>
    </form>
  );
}
