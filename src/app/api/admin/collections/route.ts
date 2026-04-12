import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { asc } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { collections, gameCollections } from "@/db/schema";
import { ok, created, conflict, serverError, parseBody, generateSlug } from "@/lib/api";
import { eq } from "drizzle-orm";

const CollectionSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  coverImage: z.string().optional(),
  sortOrder: z.number().int().default(0),
  gameIds: z.array(z.number().int().positive()).default([]),
});

// GET /api/admin/collections
export async function GET(_req: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const rows = await db
      .select()
      .from(collections)
      .orderBy(asc(collections.sortOrder), asc(collections.name));
    return ok(rows);
  } catch {
    return serverError();
  }
}

// POST /api/admin/collections
export async function POST(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(CollectionSchema, body);
    if (!parsed.success) return parsed.response;
    const { gameIds, slug: inputSlug, ...data } = parsed.data;

    const slug = inputSlug?.trim() || generateSlug(data.name);

    const existing = await db
      .select({ id: collections.id })
      .from(collections)
      .where(eq(collections.slug, slug))
      .limit(1);
    if (existing.length > 0) return conflict(`Slug "${slug}" already exists`);

    const [col] = await db.insert(collections).values({ ...data, slug }).returning();

    if (gameIds.length > 0) {
      await db
        .insert(gameCollections)
        .values(gameIds.map((gameId, i) => ({ gameId, collectionId: col.id, sortOrder: i })));
    }

    return created({ id: col.id, slug: col.slug });
  } catch {
    return serverError();
  }
}
