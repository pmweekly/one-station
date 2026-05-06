import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { desc, sql, like, eq, and, inArray, count } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import {
  games,
  gameCategories,
  gameCollections,
} from "@/db/schema";
import {
  ok,
  created,
  paginatedOk,
  badRequest,
  notFound,
  conflict,
  serverError,
  parsePagination,
  parseBody,
  generateSlug,
} from "@/lib/api";

const GameSchema = z.object({
  title: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  coverImage: z.string().url().or(z.literal("")),
  gameType: z.enum(["URL", "FILE"]),
  gameUrl: z.string().min(1),
  entryFile: z.string().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "UNPUBLISHED"]).default("DRAFT"),
  tags: z.array(z.string()).default([]),
  screenshots: z.array(z.string()).default([]),
  categoryIds: z.array(z.number().int().positive()).default([]),
  collectionIds: z.array(z.number().int().positive()).default([]),
  metaTitle: z.string().max(200).optional(),
  metaDesc: z.string().max(500).optional(),
});

// GET /api/admin/games
export async function GET(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const url = new URL(request.url);
    const { page, pageSize, offset } = parsePagination(url);

    const q = url.searchParams.get("q") ?? "";
    const statusFilter = url.searchParams.get("status");

    const conditions = [];
    if (q) conditions.push(like(games.title, `%${q}%`));
    if (statusFilter && statusFilter !== "all") {
      const validStatuses = ["DRAFT", "PUBLISHED", "UNPUBLISHED"] as const;
      if (validStatuses.includes(statusFilter as typeof validStatuses[number])) {
        conditions.push(eq(games.status, statusFilter as typeof validStatuses[number]));
      }
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, countResult] = await Promise.all([
      db
        .select()
        .from(games)
        .where(where)
        .orderBy(desc(games.createdAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(games).where(where),
    ]);

    return paginatedOk(rows, countResult[0]?.count ?? 0, page, pageSize);
  } catch {
    return serverError();
  }
}

// POST /api/admin/games
export async function POST(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(GameSchema, body);
    if (!parsed.success) return parsed.response;
    const { categoryIds, collectionIds, tags, screenshots, slug: inputSlug, ...data } = parsed.data;

    const slug = inputSlug?.trim() || generateSlug(data.title);

    // Check slug uniqueness
    const existing = await db
      .select({ id: games.id })
      .from(games)
      .where(eq(games.slug, slug))
      .limit(1);
    if (existing.length > 0) return conflict(`Slug "${slug}" is already in use`);

    const [game] = await db
      .insert(games)
      .values({ ...data, slug, tags: JSON.stringify(tags), screenshots: JSON.stringify(screenshots) })
      .returning();

    // Insert category and collection associations
    if (categoryIds.length > 0) {
      await db
        .insert(gameCategories)
        .values(categoryIds.map((categoryId) => ({ gameId: game.id, categoryId })));
    }
    if (collectionIds.length > 0) {
      await db
        .insert(gameCollections)
        .values(collectionIds.map((collectionId, i) => ({ gameId: game.id, collectionId, sortOrder: i })));
    }

    return created({ id: game.id, slug: game.slug });
  } catch {
    return serverError();
  }
}
