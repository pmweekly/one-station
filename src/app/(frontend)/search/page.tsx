"use client";
import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import GameCard, { GameCardData } from "@/components/frontend/GameCard";

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="flex justify-center p-12"><span className="text-black/40">Loading...</span></div>}>
      <SearchContent />
    </Suspense>
  );
}

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const initialSort = (searchParams.get("sort") ?? "popular") as "popular" | "recent";

  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState(initialSort);
  const [results, setResults] = useState<GameCardData[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const doSearch = useCallback(
    async (q: string, s: string) => {
      setLoading(true);
      setSearched(true);
      try {
        const params = new URLSearchParams({ sort: s, pageSize: "24" });
        if (q.trim()) params.set("q", q.trim());
        const res = await fetch(`/api/games?${params}`);
        if (res.ok) {
          const data = await res.json() as any;
          setResults(data.data ?? []);
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (initialQuery || initialSort !== "popular") {
      doSearch(initialQuery, initialSort);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    params.set("sort", sort);
    router.push(`/search?${params}`);
    doSearch(query, sort);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <h1 className="text-xl font-semibold tracking-tight">Search Games</h1>

      <form onSubmit={handleSubmit} className="flex gap-2 items-center">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/30" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games…"
            className="w-full pl-9 pr-4 py-2 border border-black/15 rounded-full text-sm focus:outline-none focus:border-black transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-black/30 hover:text-black"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as "popular" | "recent")}
          className="border border-black/15 rounded-full px-3 py-2 text-sm focus:outline-none focus:border-black"
        >
          <option value="popular">Most Popular</option>
          <option value="recent">Most Recent</option>
        </select>
        <button type="submit" className="btn-pill btn-black text-sm px-5 py-2">
          Search
        </button>
      </form>

      {loading && <p className="text-sm text-black/40">Searching…</p>}

      {!loading && searched && results.length === 0 && (
        <p className="text-sm text-black/40">No games found. Try a different keyword.</p>
      )}

      {!loading && results.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {results.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  );
}
