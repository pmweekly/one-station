"use client";
import { useState, useEffect, useCallback } from "react";
import { MessageCircle, Send } from "lucide-react";

interface Comment {
  id: number;
  nickname: string;
  content: string;
  createdAt: string;
  isHidden: number;
}

interface Props {
  gameId: number;
  gameSlug: string;
}

export default function CommentsSection({ gameId, gameSlug }: Props) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [nickname, setNickname] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const fetchComments = useCallback(async () => {
    try {
      const res = await fetch(`/api/comments?gameId=${gameId}&page=1&pageSize=20`);
      if (res.ok) {
        const data = await res.json() as any;
        setComments(data.data ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [gameId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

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
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
        fetchComments();
      } else {
        const data = await res.json() as any;
        setError((data as any).message ?? "Failed to submit comment");
      }
    } catch {
      setError("Network error, please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-4">
      <h2 className="text-sm font-medium tracking-tight flex items-center gap-2">
        <MessageCircle size={16} />
        Comments
      </h2>

      {/* Comment form */}
      <form onSubmit={handleSubmit} className="border border-black/10 rounded-lg p-4 space-y-3">
        <input
          type="text"
          placeholder="Your name"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          maxLength={50}
          required
          className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
        />
        <textarea
          placeholder="Share your thoughts…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={500}
          required
          rows={3}
          className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm resize-none focus:outline-none focus:border-black"
        />
        {error && <p className="text-xs text-red-500">{error}</p>}
        {success && <p className="text-xs text-green-600">Comment submitted!</p>}
        <button
          type="submit"
          disabled={submitting}
          className="btn-pill btn-black text-sm px-4 py-1.5 flex items-center gap-2 disabled:opacity-50"
        >
          <Send size={14} />
          {submitting ? "Sending…" : "Post Comment"}
        </button>
      </form>

      {/* Comments list */}
      {loading ? (
        <p className="text-sm text-black/40">Loading comments…</p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-black/40">No comments yet. Be the first!</p>
      ) : (
        <ul className="space-y-4">
          {comments.map((comment) => (
            <li key={comment.id} className="border-b border-black/5 pb-4">
              <div className="flex items-baseline gap-3">
                <span className="text-sm font-medium">{comment.nickname}</span>
                <span className="text-xs text-black/30">
                  {new Date(comment.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-sm text-black/70 mt-1 leading-relaxed">{comment.content}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
