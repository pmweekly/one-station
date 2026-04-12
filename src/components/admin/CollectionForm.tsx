"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, X, Check } from "lucide-react";

interface CollectionFormData {
  name: string;
  slug: string;
  description: string;
  coverImage: string;
  gameIds: number[];
}

interface GameOption {
  id: number;
  title: string;
  slug: string;
}

interface Props {
  collectionId?: number;
}

const defaultForm: CollectionFormData = {
  name: "",
  slug: "",
  description: "",
  coverImage: "",
  gameIds: [],
};

export default function CollectionForm({ collectionId }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<CollectionFormData>(defaultForm);
  const [loading, setLoading] = useState(!!collectionId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [gameSearch, setGameSearch] = useState("");
  const [gameResults, setGameResults] = useState<GameOption[]>([]);
  const [gameSearching, setGameSearching] = useState(false);
  const [selectedGames, setSelectedGames] = useState<GameOption[]>([]);

  useEffect(() => {
    if (!collectionId) return;
    fetch(`/api/admin/collections/${collectionId}`)
      .then((r) => r.json() as any)
      .then((d: any) => {
        const c = d.data;
        setForm({
          name: c.name ?? "",
          slug: c.slug ?? "",
          description: c.description ?? "",
          coverImage: c.coverImage ?? "",
          gameIds: c.gameIds ?? [],
        });
        if (c.games) setSelectedGames(c.games);
      })
      .finally(() => setLoading(false));
  }, [collectionId]);

  const searchGames = async (q: string) => {
    if (!q.trim()) { setGameResults([]); return; }
    setGameSearching(true);
    const res = await fetch(`/api/admin/games?q=${encodeURIComponent(q)}&pageSize=10`);
    if (res.ok) {
      const d = await res.json() as any;
      setGameResults(d.data ?? []);
    }
    setGameSearching(false);
  };

  const toggleGame = (game: GameOption) => {
    if (form.gameIds.includes(game.id)) {
      setForm((f) => ({ ...f, gameIds: f.gameIds.filter((id) => id !== game.id) }));
      setSelectedGames((g) => g.filter((sg) => sg.id !== game.id));
    } else {
      setForm((f) => ({ ...f, gameIds: [...f.gameIds, game.id] }));
      setSelectedGames((g) => [...g, game]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch(
        collectionId ? `/api/admin/collections/${collectionId}` : "/api/admin/collections",
        {
          method: collectionId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      if (!res.ok) throw new Error((await res.json() as any).data?.message ?? "Save failed");
      router.push("/admin/collections");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-sm text-black/40">Loading…</p>;

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">
          {collectionId ? "Edit Collection" : "New Collection"}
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

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Name *</label>
        <input
          className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          required
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Slug *</label>
        <input
          className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
          value={form.slug}
          onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") }))}
          required
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Description</label>
        <textarea
          className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm resize-none focus:outline-none focus:border-black"
          rows={2}
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
        />
      </div>

      {/* Game picker */}
      <div className="space-y-3">
        <label className="text-sm font-medium">Games</label>
        {selectedGames.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {selectedGames.map((g) => (
              <span
                key={g.id}
                className="flex items-center gap-1.5 text-xs px-2.5 py-1 bg-black text-white rounded-full"
              >
                {g.title}
                <button
                  type="button"
                  onClick={() => toggleGame(g)}
                  className="opacity-60 hover:opacity-100"
                >
                  <X size={10} />
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/30" />
          <input
            type="text"
            value={gameSearch}
            onChange={(e) => { setGameSearch(e.target.value); searchGames(e.target.value); }}
            placeholder="Search games to add…"
            className="w-full pl-8 pr-3 py-1.5 border border-black/15 rounded-md text-sm focus:outline-none focus:border-black"
          />
        </div>
        {gameSearching && <p className="text-xs text-black/40">Searching…</p>}
        {gameResults.length > 0 && (
          <ul className="border border-black/10 rounded-md divide-y divide-black/5 max-h-48 overflow-y-auto">
            {gameResults.map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  onClick={() => toggleGame(g)}
                  className="w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-black/3 transition-colors"
                >
                  {g.title}
                  {form.gameIds.includes(g.id) && <Check size={14} className="text-green-600" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </form>
  );
}
