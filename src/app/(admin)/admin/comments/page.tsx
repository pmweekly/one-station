"use client";
import { useState, useEffect } from "react";
import { Eye, EyeOff, Trash2, Search } from "lucide-react";

interface Comment {
  id: number;
  nickname: string;
  content: string;
  gameId: number;
  isHidden: number;
  createdAt: string;
}

export default function AdminCommentsPage() {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hidden, setHidden] = useState<"" | "true" | "false">("");
  const [hasMore, setHasMore] = useState(false);
  const PAGE_SIZE = 20;

  const load = async (p: number, h: string) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(p), pageSize: String(PAGE_SIZE) });
    if (h) params.set("hidden", h);
    const res = await fetch(`/api/admin/comments?${params}`);
    if (res.ok) {
      const d = await res.json() as any;
      setComments(d.data ?? []);
      setHasMore((d.data?.length ?? 0) === PAGE_SIZE);
    }
    setLoading(false);
  };

  useEffect(() => { load(page, hidden); }, [page, hidden]);

  const handleToggleHide = async (id: number, currentlyHidden: boolean) => {
    await fetch(`/api/admin/comments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hidden: !currentlyHidden }),
    });
    load(page, hidden);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this comment?")) return;
    await fetch(`/api/admin/comments/${id}`, { method: "DELETE" });
    load(page, hidden);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Comments</h1>
        <select
          value={hidden}
          onChange={(e) => { setHidden(e.target.value as "" | "true" | "false"); setPage(1); }}
          className="border border-black/15 rounded-full px-3 py-1.5 text-sm focus:outline-none focus:border-black"
        >
          <option value="">All</option>
          <option value="false">Visible</option>
          <option value="true">Hidden</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 rounded bg-black/5 animate-pulse" />
          ))}
        </div>
      ) : comments.length === 0 ? (
        <p className="text-sm text-black/40 py-8 text-center">No comments found.</p>
      ) : (
        <div className="border border-black/10 rounded-lg divide-y divide-black/5">
          {comments.map((c) => (
            <div key={c.id} className={`px-4 py-3 flex items-start gap-3 ${c.isHidden ? "opacity-50" : ""}`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{c.nickname}</span>
                  <span className="text-xs text-black/30">
                    Game #{c.gameId} · {new Date(c.createdAt).toLocaleDateString()}
                  </span>
                  {c.isHidden === 1 && (
                    <span className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded">hidden</span>
                  )}
                </div>
                <p className="text-sm text-black/60 mt-0.5 line-clamp-2">{c.content}</p>
              </div>
              <div className="flex gap-1 shrink-0">
                <button
                  onClick={() => handleToggleHide(c.id, c.isHidden === 1)}
                  className="p-1.5 rounded hover:bg-black/5"
                  title={c.isHidden ? "Show" : "Hide"}
                >
                  {c.isHidden ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
                <button
                  onClick={() => handleDelete(c.id)}
                  className="p-1.5 rounded hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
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
