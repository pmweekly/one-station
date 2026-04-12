import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, desc, like, and, sql, inArray } from "drizzle-orm";
import { createDb } from "@/db";
import { games, gameCategories, gameCollections, categories, collections } from "@/db/schema";
import {
  paginatedOk,
  serverError,
  parsePagination,
} from "@/lib/api";

// GET /api/games — public, published only
export async function GET(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const url = new URL(request.url);
    const { page, pageSize, offset } = parsePagination(url);

    const q = url.searchParams.get("q") ?? "";
    const categorySlug = url.searchParams.get("categorySlug");
    const collectionSlug = url.searchParams.get("collectionSlug");
    const sort = url.searchParams.get("sort") ?? "recent";

    // Build base where conditions
    const conditions = [eq(games.status, "PUBLISHED")];
    if (q) conditions.push(like(games.title, `%${q}%`));

    // If filtering by category or collection, we need a subquery of matching game IDs
    let gameIdFilter: number[] | null = null;

    if (categorySlug) {
      const rows = await db
        .select({ gameId: gameCategories.gameId })
        .from(gameCategories)
        .innerJoin(categories, eq(gameCategories.categoryId, categories.id))
        .where(eq(categories.slug, categorySlug));
      gameIdFilter = rows.map((r) => r.gameId);
      if (gameIdFilter.length === 0) {
        return paginatedOk([], 0, page, pageSize);
      }
    }

    if (collectionSlug) {
      const rows = await db
        .select({ gameId: gameCollections.gameId })
        .from(gameCollections)
        .innerJoin(collections, eq(gameCollections.collectionId, collections.id))
        .where(eq(collections.slug, collectionSlug));
      gameIdFilter = rows.map((r) => r.gameId);
      if (gameIdFilter.length === 0) {
        return paginatedOk([], 0, page, pageSize);
      }
    }

    if (gameIdFilter) conditions.push(inArray(games.id, gameIdFilter));

    const where = and(...conditions);
    const orderBy = sort === "popular" ? desc(games.playCount) : desc(games.createdAt);

    const [rows, countResult] = await Promise.all([
      db
        .select({
          id: games.id,
          title: games.title,
          slug: games.slug,
          coverImage: games.coverImage,
          playCount: games.playCount,
          tags: games.tags,
          createdAt: games.createdAt,
        })
        .from(games)
        .where(where)
        .orderBy(orderBy)
        .limit(pageSize)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(games).where(where),
    ]);

    return paginatedOk(rows, countResult[0]?.count ?? 0, page, pageSize);
  } catch {
    return serverError();
  }
}
