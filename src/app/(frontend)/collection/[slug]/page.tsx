import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, desc, and } from "drizzle-orm";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { createDb } from "@/db";
import { games, gameCollections, collections } from "@/db/schema";
import GameCard from "@/components/frontend/GameCard";

export const revalidate = 120;

interface Props {
  params: Promise<{ slug: string }>;
}

async function getCollectionData(slug: string) {
  const { env } = await getCloudflareContext({ async: true });
  const db = createDb(env.DB);

  const col = await db.query.collections.findFirst({
    where: eq(collections.slug, slug),
  });
  if (!col) return null;

  const rows = await db
    .select({
      id: games.id,
      title: games.title,
      slug: games.slug,
      coverImage: games.coverImage,
      playCount: games.playCount,
      rating: games.rating,
      tags: games.tags,
    })
    .from(gameCollections)
    .innerJoin(games, eq(gameCollections.gameId, games.id))
    .where(
      and(eq(gameCollections.collectionId, col.id), eq(games.status, "PUBLISHED"))
    )
    .orderBy(gameCollections.sortOrder)
    .limit(50);

  return { collection: col, games: rows };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCollectionData(slug);
  if (!data) return { title: "Collection Not Found" };
  return {
    title: data.collection.name,
    description: data.collection.description ?? `Games in ${data.collection.name}`,
  };
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const data = await getCollectionData(slug);
  if (!data) notFound();
  const { collection, games: colGames } = data;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <nav className="text-xs text-black/40 mb-6 flex gap-1.5">
        <Link href="/" className="hover:text-black">Home</Link>
        <span>/</span>
        <span className="text-black/70">{collection.name}</span>
      </nav>

      <div className="mb-8 flex items-start gap-4">
        {collection.coverImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={collection.coverImage}
            alt={collection.name}
            className="w-20 h-20 rounded-lg object-cover shrink-0"
          />
        )}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{collection.name}</h1>
          {collection.description && (
            <p className="mt-1 text-sm text-black/50 max-w-xl">{collection.description}</p>
          )}
          <p className="mt-1 text-xs text-black/30">{colGames.length} games</p>
        </div>
      </div>

      {colGames.length === 0 ? (
        <p className="text-sm text-black/40">No games in this collection yet.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {colGames.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  );
}
