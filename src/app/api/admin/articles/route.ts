import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { desc, sql, eq, like, and } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { articles } from "@/db/schema";
import {
  ok,
  created,
  paginatedOk,
  conflict,
  serverError,
  parsePagination,
  parseBody,
  generateSlug,
} from "@/lib/api";

const ArticleSchema = z.object({
  title: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).optional(),
  summary: z.string().optional(),
  content: z.string().default(""),
  coverImage: z.string().optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  metaTitle: z.string().max(200).optional(),
  metaDesc: z.string().max(500).optional(),
});

// GET /api/admin/articles
export async function GET(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const url = new URL(request.url);
    const { page, pageSize, offset } = parsePagination(url);
    const statusFilter = url.searchParams.get("status");

    const conditions = [];
    if (statusFilter && statusFilter !== "all") {
      conditions.push(eq(articles.status, statusFilter as "DRAFT" | "PUBLISHED"));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, countResult] = await Promise.all([
      db
        .select({
          id: articles.id,
          title: articles.title,
          slug: articles.slug,
          status: articles.status,
          publishedAt: articles.publishedAt,
          createdAt: articles.createdAt,
        })
        .from(articles)
        .where(where)
        .orderBy(desc(articles.createdAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(articles).where(where),
    ]);

    return paginatedOk(rows, countResult[0]?.count ?? 0, page, pageSize);
  } catch {
    return serverError();
  }
}

// POST /api/admin/articles
export async function POST(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(ArticleSchema, body);
    if (!parsed.success) return parsed.response;
    const { slug: inputSlug, ...data } = parsed.data;

    const slug = inputSlug?.trim() || generateSlug(data.title);

    const existing = await db
      .select({ id: articles.id })
      .from(articles)
      .where(eq(articles.slug, slug))
      .limit(1);
    if (existing.length > 0) return conflict(`Slug "${slug}" already exists`);

    const publishedAt =
      data.status === "PUBLISHED" ? new Date() : undefined;

    const [article] = await db
      .insert(articles)
      .values({ ...data, slug, publishedAt })
      .returning();

    return created({ id: article.id, slug: article.slug });
  } catch {
    return serverError();
  }
}
