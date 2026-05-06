"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";

interface Props {
  pageId?: number; // undefined = new page
}

export default function PageForm({ pageId }: Props) {
  const router = useRouter();
  const isNew = !pageId;

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [content, setContent] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [isPublished, setIsPublished] = useState(true);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDesc, setMetaDesc] = useState("");
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isNew) {
      fetch(`/api/admin/pages/${pageId}`)
        .then(r => r.json())
        .then((d: any) => {
          setTitle(d.data?.title ?? "");
          setSlug(d.data?.slug ?? "");
          setContent(d.data?.content ?? "");
          setSortOrder(d.data?.sortOrder ?? 0);
          setIsPublished(d.data?.isPublished ?? true);
          setMetaTitle(d.data?.metaTitle ?? "");
          setMetaDesc(d.data?.metaDesc ?? "");
          setLoading(false);
        });
    }
  }, [pageId, isNew]);

  // Auto-generate slug from title for new pages
  useEffect(() => {
    if (isNew && title) {
      setSlug(title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
    }
  }, [title, isNew]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const body = { title, slug, content, sortOrder, isPublished, metaTitle: metaTitle || undefined, metaDesc: metaDesc || undefined };
    const res = await fetch(isNew ? "/api/admin/pages" : `/api/admin/pages/${pageId}`, {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      router.push("/admin/pages");
    } else {
      const d = await res.json() as any;
      setError(d.message ?? "Failed to save");
      setSaving(false);
    }
  };

  if (loading) return <p className="text-sm text-black/40">Loading…</p>;

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/pages" className="p-1.5 rounded hover:bg-black/5 text-black/40 hover:text-black">
          <ArrowLeft size={18} />
        </Link>
        <h1 className="text-xl font-semibold tracking-tight">{isNew ? "New Page" : "Edit Page"}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded">{error}</p>}

        <div>
          <label className="block text-sm font-medium mb-1">Title *</label>
          <input value={title} onChange={e => setTitle(e.target.value)} required maxLength={200}
            className="w-full border border-black/15 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-black" />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Slug *</label>
          <div className="flex items-center gap-2">
            <span className="text-sm text-black/40">/pages/</span>
            <input value={slug} onChange={e => setSlug(e.target.value)} required maxLength={200}
              className="flex-1 border border-black/15 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-black font-mono" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Content (HTML)</label>
          <textarea value={content} onChange={e => setContent(e.target.value)} rows={16}
            className="w-full border border-black/15 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-black font-mono resize-y" />
          <p className="text-xs text-black/40 mt-1">You can use HTML tags for formatting.</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Sort Order</label>
            <input type="number" value={sortOrder} onChange={e => setSortOrder(Number(e.target.value))}
              className="w-full border border-black/15 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-black" />
          </div>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isPublished} onChange={e => setIsPublished(e.target.checked)} className="w-4 h-4" />
              <span className="text-sm font-medium">Published (show in footer)</span>
            </label>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Meta Title</label>
          <input value={metaTitle} onChange={e => setMetaTitle(e.target.value)} maxLength={200}
            className="w-full border border-black/15 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-black" />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Meta Description</label>
          <textarea value={metaDesc} onChange={e => setMetaDesc(e.target.value)} maxLength={500} rows={2}
            className="w-full border border-black/15 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-black resize-none" />
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving}
            className="btn-pill btn-black text-sm px-5 py-2 flex items-center gap-2 disabled:opacity-50">
            <Save size={14} />
            {saving ? "Saving…" : "Save Page"}
          </button>
        </div>
      </form>
    </div>
  );
}
