import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, desc, and } from "drizzle-orm";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { createDb } from "@/db";
import { games, gameCategories, categories } from "@/db/schema";
import GameCard from "@/components/frontend/GameCard";

export const revalidate = 120;

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

async function getCategoryData(slug: string, page: number) {
  const { env } = await getCloudflareContext({ async: true });
  const db = createDb(env.DB);
  const pageSize = 24;
  const offset = (page - 1) * pageSize;

  const cat = await db.query.categories.findFirst({
    where: eq(categories.slug, slug),
  });
  if (!cat) return null;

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
    .from(gameCategories)
    .innerJoin(games, eq(gameCategories.gameId, games.id))
    .where(
      and(eq(gameCategories.categoryId, cat.id), eq(games.status, "PUBLISHED"))
    )
    .orderBy(desc(games.playCount))
    .limit(pageSize)
    .offset(offset);

  return { category: cat, games: rows, page, pageSize };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCategoryData(slug, 1);
  if (!data) return { title: "Not Found" };
  return {
    title: data.category.name,
    description:
      data.category.description ?? `Play ${data.category.name} games online`,
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10));

  const data = await getCategoryData(slug, page);
  if (!data) notFound();
  const { category, games: categoryGames, pageSize } = data;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <nav className="text-xs mb-6 flex gap-1.5" style={{ color: "var(--frontend-text-soft)" }}>
        <Link
          href="/"
          className="hover:underline underline-offset-2"
          style={{ color: "var(--frontend-text-muted)" }}
        >
          Home
        </Link>
        <span>/</span>
        <span style={{ color: "var(--frontend-text-primary)" }}>{category.name}</span>
      </nav>

      <div className="mb-8">
        <h1
          className="text-2xl font-semibold tracking-tight"
          style={{ color: "var(--frontend-title)" }}
        >
          {category.name}
        </h1>
        {category.description && (
          <p className="mt-2 text-sm max-w-xl" style={{ color: "var(--frontend-text-muted)" }}>
            {category.description}
          </p>
        )}
      </div>

      {categoryGames.length === 0 ? (
        <p className="text-sm" style={{ color: "var(--frontend-text-soft)" }}>
          No games in this category yet.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {categoryGames.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>

          <div className="flex items-center gap-2 mt-10 justify-center">
            {page > 1 && (
              <Link
                href={`/${slug}?page=${page - 1}`}
                className="btn-pill btn-white text-sm px-4 py-1.5"
              >
                Previous
              </Link>
            )}
            {categoryGames.length === pageSize && (
              <Link
                href={`/${slug}?page=${page + 1}`}
                className="btn-pill btn-black text-sm px-4 py-1.5"
              >
                Next
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  );
}
