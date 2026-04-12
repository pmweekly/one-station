"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Gamepad2, MessageSquare, AlertTriangle, TrendingUp } from "lucide-react";

interface DashboardData {
  totalGames: number;
  publishedGames: number;
  draftGames: number;
  totalCategories: number;
  totalCollections: number;
  totalArticles: number;
  totalComments: number;
  totalFeedbacks: number;
  recentComments: { id: number; nickname: string; content: string; gameId: number }[];
  recentFeedbacks: { id: number; type: string; content: string | null; gameTitle: string | null }[];
  topGames: { id: number; title: string; playCount: number }[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then((r) => r.json() as any)
      .then((d: any) => setData(d.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton h="h-8 w-40" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} h="h-24" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return <p className="text-sm text-black/40">Failed to load dashboard.</p>;

  const stats = [
    { label: "Total Games", value: data.totalGames, sub: `${data.publishedGames} published`, href: "/admin/games" },
    { label: "Drafts", value: data.draftGames, href: "/admin/games?status=DRAFT" },
    { label: "Comments", value: data.totalComments, href: "/admin/comments" },
    { label: "Feedback", value: data.totalFeedbacks, href: "/admin/feedback" },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="border border-black/10 rounded-lg p-4 hover:border-black/30 transition-colors group"
          >
            <p className="text-2xl font-semibold tracking-tight">{(s.value ?? 0).toLocaleString()}</p>
            <p className="text-xs text-black/50 mt-0.5">{s.label}</p>
            {s.sub && <p className="text-xs text-black/30 mt-0.5">{s.sub}</p>}
          </Link>
        ))}
      </div>

      {/* Three panels */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Top Games */}
        <section className="border border-black/10 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-medium mono-label text-black/40 flex items-center gap-1.5">
            <TrendingUp size={12} /> Top Games
          </h2>
          {data.topGames.length === 0 ? (
            <p className="text-xs text-black/30">No data yet.</p>
          ) : (
            <ol className="space-y-2">
              {data.topGames.map((g, i) => (
                <li key={g.id} className="flex items-center gap-2 text-sm">
                  <span className="text-xs text-black/30 w-4 shrink-0">{i + 1}</span>
                  <Link href={`/admin/games/${g.id}`} className="flex-1 truncate hover:underline">
                    {g.title}
                  </Link>
                  <span className="text-xs text-black/40 shrink-0">
                    {(g.playCount ?? 0).toLocaleString()}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Recent Comments */}
        <section className="border border-black/10 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-medium mono-label text-black/40 flex items-center gap-1.5">
            <MessageSquare size={12} /> Recent Comments
          </h2>
          {data.recentComments.length === 0 ? (
            <p className="text-xs text-black/30">No comments yet.</p>
          ) : (
            <ul className="space-y-2">
              {data.recentComments.map((c) => (
                <li key={c.id} className="text-xs border-b border-black/5 pb-2">
                  <span className="font-medium">{c.nickname}</span>
                  <p className="text-black/50 mt-0.5 line-clamp-2">{c.content}</p>
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/comments" className="text-xs underline underline-offset-4 text-black/40">
            View all
          </Link>
        </section>

        {/* Recent Feedback */}
        <section className="border border-black/10 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-medium mono-label text-black/40 flex items-center gap-1.5">
            <AlertTriangle size={12} /> Recent Feedback
          </h2>
          {data.recentFeedbacks.length === 0 ? (
            <p className="text-xs text-black/30">No feedback yet.</p>
          ) : (
            <ul className="space-y-2">
              {data.recentFeedbacks.map((f) => (
                <li key={f.id} className="text-xs border-b border-black/5 pb-2">
                  <span className="font-medium">{f.gameTitle ?? "Unknown game"}</span>
                  <p className="text-black/50 mt-0.5">
                    [{f.type}] {f.content ?? "—"}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/feedback" className="text-xs underline underline-offset-4 text-black/40">
            View all
          </Link>
        </section>
      </div>

      {/* Quick actions */}
      <div className="flex flex-wrap gap-2">
        <Link href="/admin/games/new" className="btn-pill btn-black text-sm px-4 py-1.5">
          + Add Game
        </Link>
        <Link href="/admin/articles/new" className="btn-pill btn-white text-sm px-4 py-1.5">
          + New Article
        </Link>
        <Link href="/admin/layout" className="btn-pill btn-white text-sm px-4 py-1.5">
          Layout Builder
        </Link>
        <Link href="/admin/settings" className="btn-pill btn-white text-sm px-4 py-1.5">
          Site Settings
        </Link>
      </div>
    </div>
  );
}

function Skeleton({ h }: { h: string }) {
  return <div className={`${h} rounded-lg bg-black/5 animate-pulse`} />;
}
