"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Upload, X, Loader2 } from "lucide-react";

interface GameFormData {
  title: string;
  slug: string;
  description: string;
  coverImage: string;
  gameType: "URL" | "FILE";
  gameUrl: string;
  entryFile: string;
  status: "DRAFT" | "PUBLISHED" | "UNPUBLISHED";
  tags: string; // comma-separated input
  screenshots: string; // newline-separated URLs
  metaTitle: string;
  metaDesc: string;
  categoryIds: number[];
}

const defaultForm: GameFormData = {
  title: "",
  slug: "",
  description: "",
  coverImage: "",
  gameType: "URL",
  gameUrl: "",
  entryFile: "index.html",
  status: "DRAFT",
  tags: "",
  screenshots: "",
  metaTitle: "",
  metaDesc: "",
  categoryIds: [],
};

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

interface Props {
  gameId?: number;
}

export default function GameFormPage({ gameId }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<GameFormData>(defaultForm);
  const [loading, setLoading] = useState(!!gameId);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [coverUploading, setCoverUploading] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const metaTitleAuto = useRef(true);
  const metaDescAuto = useRef(true);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json() as Promise<any>)
      .then((d: any) => {
        setCategories((d.data ?? []).map((c: any) => ({ id: c.id, name: c.name })));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!gameId) return;
    fetch(`/api/admin/games/${gameId}`)
      .then((r) => r.json() as Promise<any>)
      .then((d: any) => {
        const g = d.data;
        if (g.metaTitle) metaTitleAuto.current = false;
        if (g.metaDesc) metaDescAuto.current = false;
        setForm({
          title: g.title ?? "",
          slug: g.slug ?? "",
          description: g.description ?? "",
          coverImage: g.coverImage ?? "",
          gameType: g.gameType ?? "URL",
          gameUrl: g.gameUrl ?? "",
          entryFile: g.entryFile ?? "index.html",
          status: g.status ?? "DRAFT",
          tags: Array.isArray(g.tags)
            ? g.tags.join(", ")
            : typeof g.tags === "string"
            ? JSON.parse(g.tags || "[]").join(", ")
            : "",
          screenshots: Array.isArray(g.screenshots)
            ? g.screenshots.join("\n")
            : typeof g.screenshots === "string"
            ? JSON.parse(g.screenshots || "[]").join("\n")
            : "",
          metaTitle: g.metaTitle ?? "",
          metaDesc: g.metaDesc ?? "",
          categoryIds: g.categories?.map((c: any) => c.categoryId) ?? [],
        });
      })
      .finally(() => setLoading(false));
  }, [gameId]);

  const set = <K extends keyof GameFormData>(key: K, value: GameFormData[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleTitleChange = (value: string) => {
    setForm((f) => ({
      ...f,
      title: value,
      metaTitle: metaTitleAuto.current ? value.slice(0, 70) : f.metaTitle,
    }));
  };

  const handleDescriptionChange = (value: string) => {
    setForm((f) => ({
      ...f,
      description: value,
      metaDesc: metaDescAuto.current ? stripHtml(value).slice(0, 160) : f.metaDesc,
    }));
  };

  const handleMetaTitleChange = (value: string) => {
    metaTitleAuto.current = false;
    set("metaTitle", value);
  };

  const handleMetaDescChange = (value: string) => {
    metaDescAuto.current = false;
    set("metaDesc", value);
  };

  const toggleCategory = (id: number) => {
    setForm((f) => ({
      ...f,
      categoryIds: f.categoryIds.includes(id)
        ? f.categoryIds.filter((c) => c !== id)
        : [...f.categoryIds, id],
    }));
  };

  const handleCoverUpload = async (file: File) => {
    setCoverUploading(true);
    try {
      const presignRes = await fetch(
        `/api/upload/presign?type=image&contentType=${encodeURIComponent(file.type)}`
      );
      if (!presignRes.ok) throw new Error("Failed to get presigned URL");
      const { uploadUrl, publicUrl } = await presignRes.json().then((d: any) => d.data as { uploadUrl: string; publicUrl: string });
      await fetch(uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
      set("coverImage", publicUrl);
    } catch {
      setErrors(["Image upload failed."]);
    } finally {
      setCoverUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors([]);
    try {
      const tagsArray = form.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        title: form.title,
        slug: form.slug,
        description: form.description,
        coverImage: form.coverImage,
        gameType: form.gameType,
        gameUrl: form.gameUrl,
        entryFile: form.entryFile,
        status: form.status,
        tags: tagsArray,
        screenshots: form.screenshots
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        metaTitle: form.metaTitle,
        metaDesc: form.metaDesc,
        categoryIds: form.categoryIds,
      };

      const res = await fetch(gameId ? `/api/admin/games/${gameId}` : "/api/admin/games", {
        method: gameId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const d = await res.json() as any;
        const msg: string = d.error ?? d.message ?? "Save failed";
        setErrors(msg.split("; ").map((s: string) => s.trim()).filter(Boolean));
        return;
      }

      router.push("/admin/games");
    } catch (e: unknown) {
      setErrors([e instanceof Error ? e.message : "Save failed"]);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-sm text-black/40">Loading…</p>;

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">
          {gameId ? "Edit Game" : "New Game"}
        </h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="btn-pill btn-white text-sm px-4 py-1.5"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-pill btn-black text-sm px-4 py-1.5 flex items-center gap-2 disabled:opacity-50"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="border border-red-200 bg-red-50 text-red-700 rounded-md px-4 py-3 text-sm space-y-1">
          {errors.map((e, i) => (
            <p key={i}>{e}</p>
          ))}
        </div>
      )}

      <Field label="Title" required>
        <input
          className="field-input"
          value={form.title}
          onChange={(e) => handleTitleChange(e.target.value)}
          required
          maxLength={200}
        />
      </Field>

      <Field label="Slug" required hint="URL-safe identifier, e.g. my-awesome-game">
        <input
          className="field-input"
          value={form.slug}
          onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
          required
          maxLength={200}
        />
      </Field>

      <Field label="Cover Image">
        <div className="flex gap-3 items-start">
          {form.coverImage && (
            <div className="relative w-24 h-18 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={form.coverImage} alt="Cover" className="w-24 h-18 rounded object-cover border border-black/10" />
              <button
                type="button"
                onClick={() => set("coverImage", "")}
                className="absolute -top-1 -right-1 bg-black text-white rounded-full w-4 h-4 flex items-center justify-center"
              >
                <X size={10} />
              </button>
            </div>
          )}
          <div className="flex-1 space-y-2">
            <input
              className="field-input"
              value={form.coverImage}
              onChange={(e) => set("coverImage", e.target.value)}
              placeholder="https://…"
            />
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              disabled={coverUploading}
              className="btn-pill btn-white text-xs px-3 py-1 flex items-center gap-1.5 disabled:opacity-50"
            >
              {coverUploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
              Upload Image
            </button>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleCoverUpload(e.target.files[0])}
            />
          </div>
        </div>
      </Field>

      <Field label="Game Type">
        <div className="flex gap-3">
          {(["URL", "FILE"] as const).map((t) => (
            <label key={t} className="flex items-center gap-2 cursor-pointer text-sm">
              <input
                type="radio"
                value={t}
                checked={form.gameType === t}
                onChange={() => set("gameType", t)}
                className="accent-black"
              />
              {t === "URL" ? "External URL" : "Uploaded ZIP"}
            </label>
          ))}
        </div>
      </Field>

      {form.gameType === "URL" ? (
        <Field label="Game URL" required>
          <input
            className="field-input"
            type="url"
            value={form.gameUrl}
            onChange={(e) => set("gameUrl", e.target.value)}
            placeholder="https://…"
          />
        </Field>
      ) : (
        <Field label="Entry File" hint="Relative path inside the ZIP, e.g. index.html">
          <input
            className="field-input"
            value={form.entryFile}
            onChange={(e) => set("entryFile", e.target.value)}
            placeholder="index.html"
          />
        </Field>
      )}

      <Field label="Description (HTML)">
        <textarea
          className="field-input min-h-[120px] resize-y font-mono text-xs"
          value={form.description}
          onChange={(e) => handleDescriptionChange(e.target.value)}
          placeholder="<p>Describe the game…</p>"
        />
      </Field>

      <Field label="Tags" hint="Comma-separated: action, puzzle, adventure">
        <input
          className="field-input"
          value={form.tags}
          onChange={(e) => set("tags", e.target.value)}
          placeholder="action, puzzle"
        />
      </Field>

      <Field label="Screenshots" hint="One URL per line">
        <textarea
          className="field-input min-h-[80px] resize-y font-mono text-xs"
          value={form.screenshots}
          onChange={(e) => set("screenshots", e.target.value)}
          placeholder="https://example.com/shot1.png
https://example.com/shot2.png"
        />
      </Field>

      <Field label="Status">
        <select
          className="field-input"
          value={form.status}
          onChange={(e) => set("status", e.target.value as GameFormData["status"])}
        >
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
          <option value="UNPUBLISHED">Unpublished</option>
        </select>
      </Field>

      {categories.length > 0 && (
        <Field label="Categories">
          <div className="flex flex-wrap gap-2 pt-0.5">
            {categories.map((cat) => (
              <label
                key={cat.id}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-sm cursor-pointer select-none transition-colors ${
                  form.categoryIds.includes(cat.id)
                    ? "bg-black text-white border-black"
                    : "bg-white text-black/70 border-black/20 hover:border-black/50"
                }`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={form.categoryIds.includes(cat.id)}
                  onChange={() => toggleCategory(cat.id)}
                />
                {cat.name}
              </label>
            ))}
          </div>
        </Field>
      )}

      <details className="border border-black/10 rounded-lg" open={!gameId}>
        <summary className="px-4 py-3 cursor-pointer text-sm font-medium select-none">SEO</summary>
        <div className="px-4 pb-4 space-y-4 pt-1">
          <Field
            label="Meta Title"
            hint={metaTitleAuto.current ? "Auto-synced from title — edit to override" : `${form.metaTitle.length}/70 chars`}
          >
            <input
              className="field-input"
              value={form.metaTitle}
              onChange={(e) => handleMetaTitleChange(e.target.value)}
              maxLength={70}
              placeholder="Defaults to game title"
            />
          </Field>
          <Field
            label="Meta Description"
            hint={metaDescAuto.current ? "Auto-synced from description — edit to override" : `${form.metaDesc.length}/160 chars`}
          >
            <textarea
              className="field-input resize-none"
              rows={2}
              value={form.metaDesc}
              onChange={(e) => handleMetaDescChange(e.target.value)}
              maxLength={160}
              placeholder="Defaults to stripped description text"
            />
          </Field>
        </div>
      </details>

      <style>{`
        .field-input {
          width: 100%;
          border: 1.5px solid rgba(0,0,0,0.15);
          border-radius: 6px;
          padding: 6px 10px;
          font-size: 0.875rem;
          transition: border-color 0.15s;
        }
        .field-input:focus {
          outline: none;
          border-color: black;
        }
      `}</style>
    </form>
  );
}

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">
        {label}
        {required && <span className="text-black/30 ml-0.5">*</span>}
      </label>
      {hint && <p className="text-xs text-black/40">{hint}</p>}
      {children}
    </div>
  );
}
