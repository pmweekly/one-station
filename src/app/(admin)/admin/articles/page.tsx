"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import AdminTable from "@/components/admin/AdminTable";

interface Article {
  id: number;
  title: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  publishedAt: string | null;
  createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  PUBLISHED: "bg-green-50 text-green-700 border-green-200",
  DRAFT: "bg-gray-50 text-gray-600 border-gray-200",
  ARCHIVED: "bg-orange-50 text-orange-700 border-orange-200",
};

export default function AdminArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const PAGE_SIZE = 20;

  const load = async (p: number) => {
    setLoading(true);
    const res = await fetch(`/api/admin/articles?page=${p}&pageSize=${PAGE_SIZE}`);
    if (res.ok) {
      const d = await res.json() as any;
      setArticles(d.data ?? []);
      setHasMore((d.data?.length ?? 0) === PAGE_SIZE);
    }
    setLoading(false);
  };

  useEffect(() => { load(page); }, [page]);

  const handleDelete = async (id: number, title: string) => {
    if (!confirm(`Delete "${title}"?`)) return;
    await fetch(`/api/admin/articles/${id}`, { method: "DELETE" });
    load(page);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Articles</h1>
        <Link
          href="/admin/articles/new"
          className="btn-pill btn-black text-sm px-4 py-1.5 flex items-center gap-1.5"
        >
          <Plus size={14} /> New Article
        </Link>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 rounded bg-black/5 animate-pulse" />
          ))}
        </div>
      ) : (
        <AdminTable
          data={articles}
          keyField="id"
          columns={[
            {
              key: "title",
              label: "Title",
              render: (a) => (
                <Link href={`/admin/articles/${a.id}`} className="font-medium hover:underline">
                  {a.title}
                </Link>
              ),
            },
            {
              key: "status",
              label: "Status",
              render: (a) => (
                <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_COLORS[a.status]}`}>
                  {a.status}
                </span>
              ),
            },
            {
              key: "publishedAt",
              label: "Published",
              render: (a) =>
                a.publishedAt
                  ? new Date(a.publishedAt).toLocaleDateString()
                  : <span className="text-black/30">—</span>,
            },
            {
              key: "actions",
              label: "",
              className: "w-20",
              render: (a) => (
                <div className="flex gap-1">
                  <Link href={`/admin/articles/${a.id}`} className="p-1.5 rounded hover:bg-black/5">
                    <Pencil size={14} />
                  </Link>
                  <button
                    onClick={() => handleDelete(a.id, a.title)}
                    className="p-1.5 rounded hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}

      <div className="flex items-center gap-2">
        <button
          disabled={page === 1}
          onClick={() => setPage((p) => p - 1)}
          className="btn-pill btn-white text-sm px-4 py-1.5 disabled:opacity-40"
        >
          Previous
        </button>
        <span className="text-sm text-black/40">Page {page}</span>
        <button
          disabled={!hasMore}
          onClick={() => setPage((p) => p + 1)}
          className="btn-pill btn-white text-sm px-4 py-1.5 disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}
