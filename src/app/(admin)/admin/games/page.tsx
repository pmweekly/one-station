"use client";
import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Plus, Search, Pencil, Trash2, Eye, EyeOff, Home } from "lucide-react";
import AdminTable from "@/components/admin/AdminTable";

interface Game {
  id: number;
  title: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED" | "UNPUBLISHED";
  playCount: number;
  createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  PUBLISHED: "bg-green-50 text-green-700 border-green-200",
  DRAFT: "bg-gray-50 text-gray-600 border-gray-200",
  UNPUBLISHED: "bg-red-50 text-red-700 border-red-200",
};

export default function AdminGamesPage() {
  return (
    <Suspense fallback={<div className="flex justify-center p-8"><span className="text-black/40">Loading...</span></div>}>
      <AdminGamesContent />
    </Suspense>
  );
}

function AdminGamesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [homepageSlug, setHomepageSlug] = useState<string>("");
  const PAGE_SIZE = 20;

  const fetchHomepageSlug = async () => {
    try {
      const res = await fetch("/api/admin/settings");
      if (res.ok) {
        const data = await res.json() as any;
        setHomepageSlug(data.data?.homepage_game_slug ?? "");
      }
    } catch { /* ignore */ }
  };

  const fetchGames = async (q: string, s: string, p: number) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(p), pageSize: String(PAGE_SIZE) });
      if (q) params.set("q", q);
      if (s) params.set("status", s);
      const res = await fetch(`/api/admin/games?${params}`);
      if (res.ok) {
        const data = await res.json() as any;
        setGames(data.data ?? []);
        setHasMore((data.data?.length ?? 0) === PAGE_SIZE);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleHomepageToggle = async (id: number) => {
    await fetch(`/api/admin/games/${id}/homepage`, { method: "PATCH" });
    await fetchHomepageSlug();
  };

  useEffect(() => {
    fetchGames(search, status, page);
    fetchHomepageSlug();
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchGames(search, status, 1);
  };

  const handleStatusChange = async (id: number, newStatus: string) => {
    await fetch(`/api/admin/games/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    fetchGames(search, status, page);
  };

  const handleDelete = async (id: number, title: string) => {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    await fetch(`/api/admin/games/${id}`, { method: "DELETE" });
    fetchGames(search, status, page);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Games</h1>
        <Link href="/admin/games/new" className="btn-pill btn-black text-sm px-4 py-1.5 flex items-center gap-1.5">
          <Plus size={14} /> Add Game
        </Link>
      </div>

      {/* Filters */}
      <form onSubmit={handleSearch} className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/30" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search games…"
            className="w-full pl-8 pr-3 py-1.5 border border-black/15 rounded-full text-sm focus:outline-none focus:border-black"
          />
        </div>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); fetchGames(search, e.target.value, 1); }}
          className="border border-black/15 rounded-full px-3 py-1.5 text-sm focus:outline-none focus:border-black"
        >
          <option value="">All Statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
          <option value="UNPUBLISHED">Unpublished</option>
        </select>
        <button type="submit" className="btn-pill btn-white text-sm px-4 py-1.5">
          Search
        </button>
      </form>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-10 rounded bg-black/5 animate-pulse" />
          ))}
        </div>
      ) : (
        <AdminTable
          data={games}
          keyField="id"
          columns={[
            {
              key: "title",
              label: "Title",
              render: (g) => (
                <Link href={`/admin/games/${g.id}`} className="font-medium hover:underline underline-offset-4">
                  {g.title}
                </Link>
              ),
            },
            {
              key: "status",
              label: "Status",
              render: (g) => (
                <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_COLORS[g.status]}`}>
                  {g.status}
                </span>
              ),
            },
            {
              key: "playCount",
              label: "Plays",
              render: (g) => (g.playCount ?? 0).toLocaleString(),
            },
            {
              key: "createdAt",
              label: "Created",
              render: (g) => new Date(g.createdAt).toLocaleDateString(),
            },
            {
              key: "actions",
              label: "",
              className: "w-28",
              render: (g) => (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleHomepageToggle(g.id)}
                    className={`p-1.5 rounded ${
                      homepageSlug === g.slug
                        ? "text-blue-600 bg-blue-50 hover:bg-blue-100"
                        : "hover:bg-black/5 text-black/40"
                    }`}
                    title={homepageSlug === g.slug ? "Remove from homepage" : "Set as homepage"}
                  >
                    <Home size={14} />
                  </button>
                  <button
                    onClick={() => handleStatusChange(g.id, g.status === "PUBLISHED" ? "UNPUBLISHED" : "PUBLISHED")}
                    className="p-1.5 rounded hover:bg-black/5"
                    title={g.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                  >
                    {g.status === "PUBLISHED" ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                  <Link href={`/admin/games/${g.id}`} className="p-1.5 rounded hover:bg-black/5" title="Edit">
                    <Pencil size={14} />
                  </Link>
                  <button
                    onClick={() => handleDelete(g.id, g.title)}
                    className="p-1.5 rounded hover:bg-red-50 hover:text-red-600"
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}

      {/* Pagination */}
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
