import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, desc, and, ne } from "drizzle-orm";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { createDb } from "@/db";
import {
  games,
  gameCategories,
  categories,
  collections,
  gameCollections,
  comments,
} from "@/db/schema";
import GamePlayer from "@/components/frontend/GamePlayer";
import GameCard from "@/components/frontend/GameCard";
import CommentsSection from "@/components/frontend/CommentsSection";

export const revalidate = 60;

interface Props {
  params: Promise<{ slug: string }>;
}

async function getGame(slug: string) {
  const { env } = await getCloudflareContext({ async: true });
  const db = createDb(env.DB);

  const game = await db.query.games.findFirst({
    where: and(eq(games.slug, slug), eq(games.status, "PUBLISHED")),
  });
  if (!game) return null;

  const [gameCats, gameColls, relatedGames] = await Promise.all([
    db
      .select({ id: categories.id, name: categories.name, slug: categories.slug })
      .from(gameCategories)
      .innerJoin(categories, eq(gameCategories.categoryId, categories.id))
      .where(eq(gameCategories.gameId, game.id)),

    db
      .select({ id: collections.id, name: collections.name, slug: collections.slug })
      .from(gameCollections)
      .innerJoin(collections, eq(gameCollections.collectionId, collections.id))
      .where(eq(gameCollections.gameId, game.id)),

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
      .where(and(eq(games.status, "PUBLISHED"), ne(games.id, game.id)))
      .orderBy(desc(games.playCount))
      .limit(6),
  ]);

  return { game, gameCats, gameColls, relatedGames };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getGame(slug);
  if (!data) return { title: "Game Not Found" };
  const { game } = data;
  return {
    title: game.metaTitle ?? game.title,
    description: game.metaDesc ?? game.description?.replace(/<[^>]*>/g, "").slice(0, 160),
    openGraph: {
      title: game.title,
      images: game.coverImage ? [{ url: game.coverImage }] : [],
    },
  };
}

export default async function GameDetailPage({ params }: Props) {
  const { slug } = await params;
  const data = await getGame(slug);
  if (!data) notFound();

  const { game, gameCats, gameColls, relatedGames } = data;
  const r2BaseUrl = process.env.R2_PUBLIC_BASE_URL ?? "";

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="text-xs text-black/40 mb-4 flex flex-wrap gap-1.5 items-center">
        <Link href="/" className="hover:text-black">Home</Link>
        <span>/</span>
        {gameCats[0] && (
          <>
            <Link href={`/category/${gameCats[0].slug}`} className="hover:text-black">
              {gameCats[0].name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-black/70 truncate max-w-[200px]">{game.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-6">
          <GamePlayer
            gameUrl={game.gameUrl}
            title={game.title}
            gameType={game.gameType}
            entryFile={game.entryFile}
            r2BaseUrl={r2BaseUrl}
            slug={game.slug}
          />

          {/* Title + meta */}
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{game.title}</h1>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-black/50">
              <span>{(game.playCount ?? 0).toLocaleString()} plays</span>
              {game.rating > 0 && <span>★ {game.rating.toFixed(1)}</span>}
              {gameCats.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  className="px-2.5 py-0.5 rounded-full border border-black/15 hover:bg-black hover:text-white hover:border-black transition-colors text-xs"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Description */}
          {game.description && (
            <div
              className="prose prose-sm max-w-none text-black/70"
              dangerouslySetInnerHTML={{ __html: game.description }}
            />
          )}

          {/* Collections */}
          {gameColls.length > 0 && (
            <div>
              <h2 className="text-xs mono-label text-black/40 mb-2">Collections</h2>
              <div className="flex flex-wrap gap-2">
                {gameColls.map((col) => (
                  <Link
                    key={col.id}
                    href={`/collection/${col.slug}`}
                    className="px-3 py-1 rounded-full border border-black/15 text-sm hover:bg-black hover:text-white transition-colors"
                  >
                    {col.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Feedback */}
          <GameFeedbackButton slug={game.slug} />

          {/* Comments */}
          <CommentsSection gameId={game.id} gameSlug={game.slug} />
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          <h2 className="text-xs mono-label text-black/40">More Games</h2>
          <div className="grid grid-cols-2 gap-2">
            {relatedGames.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

function GameFeedbackButton({ slug }: { slug: string }) {
  return (
    <details className="text-sm group">
      <summary className="cursor-pointer text-black/40 hover:text-black list-none flex items-center gap-1.5">
        <span className="text-xs">⚑</span> Report an issue
      </summary>
      <GameFeedbackForm slug={slug} />
    </details>
  );
}

function GameFeedbackForm({ slug }: { slug: string }) {
  return (
    <form
      className="mt-3 border border-black/10 rounded-lg p-4 space-y-3"
      action={`/api/feedback`}
      method="POST"
    >
      <input type="hidden" name="gameSlug" value={slug} />
      <select
        name="type"
        className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm"
      >
        <option value="BROKEN">Game is broken</option>
        <option value="SLOW">Game is too slow</option>
        <option value="WRONG_COVER">Wrong cover image</option>
        <option value="OTHER">Other</option>
      </select>
      <textarea
        name="content"
        rows={2}
        placeholder="Optional details…"
        className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm resize-none"
      />
      <button type="submit" className="btn-pill btn-black text-sm px-4 py-1.5">
        Submit
      </button>
    </form>
  );
}
