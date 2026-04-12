"use client";
import { useEffect, useState } from "react";

interface FeedbackItem {
  id: number;
  gameId: number;
  gameTitle: string | null;
  type: string;
  content: string | null;
  createdAt: string;
}

const TYPE_COLORS: Record<string, string> = {
  BROKEN: "bg-red-50 text-red-700 border-red-200",
  SLOW: "bg-orange-50 text-orange-700 border-orange-200",
  WRONG_COVER: "bg-yellow-50 text-yellow-700 border-yellow-200",
  OTHER: "bg-gray-50 text-gray-600 border-gray-200",
};

export default function AdminFeedbackPage() {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const PAGE_SIZE = 20;

  const load = async (p: number) => {
    setLoading(true);
    const res = await fetch(`/api/admin/feedback?page=${p}&pageSize=${PAGE_SIZE}`);
    if (res.ok) {
      const d = await res.json() as any;
      setItems(d.data ?? []);
      setHasMore((d.data?.length ?? 0) === PAGE_SIZE);
    }
    setLoading(false);
  };

  useEffect(() => { load(page); }, [page]);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold tracking-tight">Game Feedback</h1>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 rounded bg-black/5 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-black/40 py-8 text-center">No feedback submitted yet.</p>
      ) : (
        <div className="border border-black/10 rounded-lg divide-y divide-black/5">
          {items.map((item) => (
            <div key={item.id} className="px-4 py-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium text-sm">{item.gameTitle ?? `Game #${item.gameId}`}</span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full border font-medium ${TYPE_COLORS[item.type] ?? TYPE_COLORS.OTHER}`}
                >
                  {item.type}
                </span>
                <span className="text-xs text-black/30 ml-auto">
                  {new Date(item.createdAt).toLocaleDateString()}
                </span>
              </div>
              {item.content && (
                <p className="text-sm text-black/50 mt-1">{item.content}</p>
              )}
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
