"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload, X } from "lucide-react";
import { useRef } from "react";

interface ArticleFormData {
  title: string;
  slug: string;
  summary: string;
  content: string;
  coverImage: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  metaTitle: string;
  metaDesc: string;
}

const defaultForm: ArticleFormData = {
  title: "",
  slug: "",
  summary: "",
  content: "",
  coverImage: "",
  status: "DRAFT",
  metaTitle: "",
  metaDesc: "",
};

interface Props {
  articleId?: number;
}

export default function ArticleForm({ articleId }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<ArticleFormData>(defaultForm);
  const [loading, setLoading] = useState(!!articleId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [coverUploading, setCoverUploading] = useState(false);
  const coverRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!articleId) return;
    fetch(`/api/admin/articles/${articleId}`)
      .then((r) => r.json() as any)
      .then((d: any) => {
        const a = d.data;
        setForm({
          title: a.title ?? "",
          slug: a.slug ?? "",
          summary: a.summary ?? "",
          content: a.content ?? "",
          coverImage: a.coverImage ?? "",
          status: a.status ?? "DRAFT",
          metaTitle: a.metaTitle ?? "",
          metaDesc: a.metaDesc ?? "",
        });
      })
      .finally(() => setLoading(false));
  }, [articleId]);

  const set = <K extends keyof ArticleFormData>(k: K, v: ArticleFormData[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const uploadCover = async (file: File) => {
    setCoverUploading(true);
    try {
      const r = await fetch(`/api/upload/presign?type=image&contentType=${encodeURIComponent(file.type)}`);
      if (!r.ok) throw new Error();
      const { uploadUrl, publicUrl } = await r.json().then((d: any) => d.data as { uploadUrl: string; publicUrl: string });
      await fetch(uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
      set("coverImage", publicUrl);
    } catch {
      setError("Image upload failed.");
    } finally {
      setCoverUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch(
        articleId ? `/api/admin/articles/${articleId}` : "/api/admin/articles",
        {
          method: articleId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      if (!res.ok) throw new Error((await res.json() as any).data?.message ?? "Save failed");
      router.push("/admin/articles");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-sm text-black/40">Loading…</p>;

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">
          {articleId ? "Edit Article" : "New Article"}
        </h1>
        <div className="flex gap-2">
          <button type="button" onClick={() => router.back()} className="btn-pill btn-white text-sm px-4 py-1.5">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-pill btn-black text-sm px-4 py-1.5 flex items-center gap-2 disabled:opacity-50"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            Save
          </button>
        </div>
      </div>

      {error && <p className="border border-red-200 bg-red-50 text-red-700 rounded px-4 py-2 text-sm">{error}</p>}

      {[
        { key: "title" as const, label: "Title", required: true },
        { key: "slug" as const, label: "Slug", required: true },
        { key: "summary" as const, label: "Summary" },
      ].map(({ key, label, required }) => (
        <div key={key} className="space-y-1.5">
          <label className="text-sm font-medium">
            {label}{required && <span className="text-black/30 ml-0.5">*</span>}
          </label>
          <input
            className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
            value={form[key]}
            onChange={(e) => set(key, e.target.value)}
            required={required}
          />
        </div>
      ))}

      {/* Cover image */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Cover Image</label>
        <div className="flex gap-3 items-start">
          {form.coverImage && (
            <div className="relative w-28 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={form.coverImage} alt="Cover" className="w-28 h-20 rounded object-cover border border-black/10" />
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
              className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
              value={form.coverImage}
              onChange={(e) => set("coverImage", e.target.value)}
              placeholder="https://…"
            />
            <button
              type="button"
              onClick={() => coverRef.current?.click()}
              disabled={coverUploading}
              className="btn-pill btn-white text-xs px-3 py-1 flex items-center gap-1.5 disabled:opacity-50"
            >
              {coverUploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
              Upload
            </button>
            <input
              ref={coverRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && uploadCover(e.target.files[0])}
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Content (HTML)</label>
        <textarea
          className="w-full border border-black/15 rounded-md px-3 py-2 text-sm min-h-[300px] resize-y font-mono focus:outline-none focus:border-black"
          value={form.content}
          onChange={(e) => set("content", e.target.value)}
          placeholder="<p>Article content…</p>"
        />
      </div>

      {/* Status */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Status</label>
        <select
          className="border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
          value={form.status}
          onChange={(e) => set("status", e.target.value as ArticleFormData["status"])}
        >
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      {/* SEO */}
      <details className="border border-black/10 rounded-lg">
        <summary className="px-4 py-3 cursor-pointer text-sm font-medium">SEO (optional)</summary>
        <div className="px-4 pb-4 space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Meta Title</label>
            <input
              className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
              value={form.metaTitle}
              onChange={(e) => set("metaTitle", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Meta Description</label>
            <textarea
              className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm resize-none focus:outline-none focus:border-black"
              rows={2}
              value={form.metaDesc}
              onChange={(e) => set("metaDesc", e.target.value)}
            />
          </div>
        </div>
      </details>
    </form>
  );
}
