import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, desc, sql } from "drizzle-orm";
import { createDb } from "@/db";
import { articles } from "@/db/schema";
import { paginatedOk, serverError, parsePagination } from "@/lib/api";

// GET /api/articles — public, published only, no content field for bandwidth efficiency
export async function GET(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const url = new URL(request.url);
    const { page, pageSize, offset } = parsePagination(url);

    const where = eq(articles.status, "PUBLISHED");

    const [rows, countResult] = await Promise.all([
      db
        .select({
          id: articles.id,
          title: articles.title,
          slug: articles.slug,
          summary: articles.summary,
          coverImage: articles.coverImage,
          publishedAt: articles.publishedAt,
        })
        .from(articles)
        .where(where)
        .orderBy(desc(articles.publishedAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(articles).where(where),
    ]);

    return paginatedOk(rows, countResult[0]?.count ?? 0, page, pageSize);
  } catch {
    return serverError();
  }
}
