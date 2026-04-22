import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, desc, and, ne } from "drizzle-orm";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createDb } from "@/db";
import {
  games,
  gameCategories,
  categories,
  collections,
  gameCollections,
} from "@/db/schema";
import GameDetailView from "@/components/frontend/GameDetailView";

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
      .limit(12),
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
    <GameDetailView
      game={game}
      gameCats={gameCats}
      gameColls={gameColls}
      relatedGames={relatedGames}
      r2BaseUrl={r2BaseUrl}
      showBreadcrumb={true}
    />
  );
}
