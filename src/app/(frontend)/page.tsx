import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, desc, inArray } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { createDb } from "@/db";
import { games, categories, siteSettings } from "@/db/schema";
import GameCard, { GameCardData } from "@/components/frontend/GameCard";
import LayoutZone from "@/components/frontend/LayoutZone";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const db = createDb(env.DB);
    const rows = await db
      .select()
      .from(siteSettings)
      .where(inArray(siteSettings.key, ["site_name", "site_description"]));
    const s: Record<string, string> = {};
    for (const r of rows) s[r.key] = r.value;
    return { title: s.site_name ?? "OneStation", description: s.site_description };
  } catch {
    return { title: "OneStation" };
  }
}

async function getHomeData() {
  const { env } = await getCloudflareContext({ async: true });
  const db = createDb(env.DB);

  const [popularGames, newGames, allCategories] = await Promise.all([
    db
      .select({
        id: games.id,
        title: games.title,
        slug: games.slug,
        coverImage: games.coverImage,
        playCount: games.playCount,
        rating: games.rating,
        tags: games.tags,
      })
      .from(games)
      .where(eq(games.status, "PUBLISHED"))
      .orderBy(desc(games.playCount))
      .limit(12),

    db
      .select({
        id: games.id,
        title: games.title,
        slug: games.slug,
        coverImage: games.coverImage,
        playCount: games.playCount,
        rating: games.rating,
        tags: games.tags,
      })
      .from(games)
      .where(eq(games.status, "PUBLISHED"))
      .orderBy(desc(games.createdAt))
      .limit(8),

    db
      .select()
      .from(categories)
      .orderBy(categories.sortOrder)
      .limit(10),
  ]);

  return { popularGames, newGames, allCategories };
}

export default async function HomePage() {
  const { popularGames, newGames, allCategories } = await getHomeData();

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-12">
      {/* Hero slot */}
      <LayoutZone zoneKey="top_content" />

      {/* Categories */}
      {allCategories.length > 0 && (
        <section>
          <h2 className="text-xs font-medium mono-label text-black/40 mb-4">Categories</h2>
          <div className="flex flex-wrap gap-2">
            {allCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                className="px-4 py-1.5 rounded-full border border-black/15 text-sm hover:bg-black hover:text-white hover:border-black transition-colors"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Popular Games */}
      {popularGames.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-lg font-semibold tracking-tight">Popular Games</h2>
            <Link href="/search?sort=popular" className="text-sm underline underline-offset-4 hover:opacity-60">
              See all
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {popularGames.map((game, i) => (
              <GameCard key={game.id} game={game} lazy={i >= 6} />
            ))}
          </div>
        </section>
      )}

      {/* New Games */}
      {newGames.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-lg font-semibold tracking-tight">New Games</h2>
            <Link href="/search?sort=recent" className="text-sm underline underline-offset-4 hover:opacity-60">
              See all
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {newGames.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </section>
      )}

      {/* Bottom zone */}
      <LayoutZone zoneKey="homepage_bottom" />
    </div>
  );
}
