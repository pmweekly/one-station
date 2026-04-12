"use client";
import { useState, useEffect } from "react";
import { Loader2, Save } from "lucide-react";

interface Setting {
  key: string;
  label: string;
  type: "text" | "url" | "textarea";
  hint?: string;
  placeholder?: string;
}

const SETTINGS: Setting[] = [
  { key: "site_name", label: "Site Name", type: "text", placeholder: "OneStation" },
  { key: "site_description", label: "Site Description", type: "textarea", placeholder: "The best online games" },
  { key: "site_logo", label: "Logo URL", type: "url", placeholder: "https://…" },
  { key: "site_favicon", label: "Favicon URL", type: "url", placeholder: "https://…/favicon.ico" },
  { key: "google_analytics", label: "Google Analytics ID", type: "text", placeholder: "G-XXXXXXXXXX" },
  { key: "robots_txt", label: "Robots.txt Override", type: "textarea", hint: "Leave empty to use the default" },
  { key: "footer_copyright", label: "Footer Copyright Text", type: "text", placeholder: "© 2025 MyGame" },
];

export default function AdminSettingsPage() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json() as any)
      .then((d: any) => { setValues(d.data ?? {}); })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) throw new Error("Save failed");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setError("Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-sm text-black/40">Loading…</p>;

  return (
    <form onSubmit={handleSave} className="max-w-xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Site Settings</h1>
        <button
          type="submit"
          disabled={saving}
          className="btn-pill btn-black text-sm px-4 py-1.5 flex items-center gap-2 disabled:opacity-50"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          {saving ? "Saving…" : saved ? "Saved!" : "Save Changes"}
        </button>
      </div>

      {error && (
        <p className="border border-red-200 bg-red-50 text-red-700 rounded px-4 py-2 text-sm">{error}</p>
      )}

      {SETTINGS.map((s) => (
        <div key={s.key} className="space-y-1.5">
          <label className="text-sm font-medium">{s.label}</label>
          {s.hint && <p className="text-xs text-black/40">{s.hint}</p>}
          {s.type === "textarea" ? (
            <textarea
              className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm min-h-[80px] resize-y focus:outline-none focus:border-black"
              value={values[s.key] ?? ""}
              onChange={(e) => setValues((v) => ({ ...v, [s.key]: e.target.value }))}
              placeholder={s.placeholder}
            />
          ) : (
            <input
              type={s.type}
              className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
              value={values[s.key] ?? ""}
              onChange={(e) => setValues((v) => ({ ...v, [s.key]: e.target.value }))}
              placeholder={s.placeholder}
            />
          )}
        </div>
      ))}
    </form>
  );
}
