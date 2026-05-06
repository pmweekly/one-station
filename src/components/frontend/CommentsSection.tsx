"use client";
import { useState, useEffect, useCallback } from "react";
import { MessageCircle, Send, User, ChevronLeft, ChevronRight } from "lucide-react";

interface Comment {
  id: number;
  nickname: string;
  content: string;
  createdAt: string | number;
}

interface Props {
  gameId: number;
}

const PAGE_SIZE = 5;

function timeAgo(raw: string | number): string {
  const date = typeof raw === "number" ? new Date(raw * 1000) : new Date(raw);
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function CommentsSection({ gameId }: Props) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [nickname, setNickname] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const fetchComments = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/comments?gameId=${gameId}&page=${p}&pageSize=${PAGE_SIZE}`);
      if (res.ok) {
        const json = await res.json() as { data?: unknown[]; total?: number };
        setComments((json.data ?? []) as Comment[]);
        setTotal(json.total ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [gameId]);

  useEffect(() => { fetchComments(page); }, [fetchComments, page]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim() || !content.trim()) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId, nickname: nickname.trim(), content: content.trim() }),
      });
      if (res.ok) {
        setContent("");
        setNickname("");
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
        // Reload first page
        setPage(1);
        fetchComments(1);
      } else {
        const json = await res.json().catch(() => ({})) as { error?: string };
        setError(json.error ?? "Failed to post comment.");
      }
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <h2 className="text-lg font-semibold flex items-center gap-2 mb-4" style={{ color: 'var(--frontend-title)' }}>
        <MessageCircle className="w-5 h-5" />
        Comments {total > 0 && <span className="text-sm font-normal" style={{ color: 'var(--frontend-text-soft)' }}>({total})</span>}
      </h2>

      {/* Post form */}
      <form onSubmit={handleSubmit} className="mb-6">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'var(--frontend-accent-strong)' }}>
            <User className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 space-y-2">
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Nickname"
              maxLength={40}
              className="w-full p-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              style={{ backgroundColor: 'var(--frontend-input-bg)', border: '1px solid var(--frontend-input-border)', color: 'var(--frontend-text-primary)' }}
              required
            />
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Add a comment..."
              maxLength={500}
              className="w-full p-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none"
              style={{ backgroundColor: 'var(--frontend-input-bg)', border: '1px solid var(--frontend-input-border)', color: 'var(--frontend-text-primary)' }}
              rows={3}
              required
            />
          </div>
        </div>
        <div className="flex justify-end mt-2">
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 px-4 py-1.5 text-sm text-white rounded-md disabled:opacity-40 cursor-pointer"
            style={{ backgroundColor: 'var(--frontend-accent-strong)' }}
          >
            <Send className="w-3.5 h-3.5" />
            {submitting ? "Posting..." : "Post"}
          </button>
        </div>
        {error && <p className="text-red-500 text-xs mt-2">{error}</p>}
        {success && <p className="text-xs mt-2" style={{ color: 'var(--frontend-accent-strong)' }}>Comment posted!</p>}
      </form>

      {/* Comments list */}
      {loading ? (
        <div className="text-sm py-4 text-center" style={{ color: 'var(--frontend-text-soft)' }}>Loading...</div>
      ) : comments.length === 0 ? (
        <div className="text-sm py-4 text-center" style={{ color: 'var(--frontend-text-soft)' }}>No comments yet. Be the first!</div>
      ) : (
        <div className="space-y-5">
          {comments.map((comment) => (
            <div key={comment.id} className="flex items-start gap-3 pb-4 border-b last:border-0" style={{ borderColor: 'var(--frontend-divider)' }}>
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-white text-sm flex-shrink-0"
                style={{ backgroundColor: 'var(--frontend-accent-strong)' }}
              >
                {comment.nickname.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-semibold text-sm" style={{ color: 'var(--frontend-text-primary)' }}>{comment.nickname}</span>
                  <span className="text-xs" style={{ color: 'var(--frontend-text-soft)' }}>{timeAgo(comment.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--frontend-text-muted)' }}>{comment.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 pt-3 border-t" style={{ borderColor: 'var(--frontend-divider)' }}>
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="flex items-center gap-1 px-3 py-1.5 rounded-md text-sm disabled:opacity-40 cursor-pointer transition-colors"
            style={{ backgroundColor: 'var(--frontend-panel-bg)', color: 'var(--frontend-text-primary)', border: '1px solid var(--frontend-divider)' }}
          >
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>
          <span className="text-xs" style={{ color: 'var(--frontend-text-soft)' }}>
            {page} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="flex items-center gap-1 px-3 py-1.5 rounded-md text-sm disabled:opacity-40 cursor-pointer transition-colors"
            style={{ backgroundColor: 'var(--frontend-panel-bg)', color: 'var(--frontend-text-primary)', border: '1px solid var(--frontend-divider)' }}
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
