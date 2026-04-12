import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { collections, gameCollections } from "@/db/schema";
import { ok, noContent, notFound, conflict, badRequest, serverError, parseBody } from "@/lib/api";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const UpdateCollectionSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  slug: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  coverImage: z.string().optional(),
  sortOrder: z.number().int().optional(),
  gameIds: z.array(z.number().int().positive()).optional(),
});

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const id = parseInt((await params).id, 10);
    if (isNaN(id)) return badRequest("Invalid ID");

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(UpdateCollectionSchema, body);
    if (!parsed.success) return parsed.response;
    const { gameIds, ...data } = parsed.data;

    if (data.slug) {
      const slugConflict = await db
        .select({ id: collections.id })
        .from(collections)
        .where(eq(collections.slug, data.slug))
        .limit(1);
      if (slugConflict.length > 0 && slugConflict[0].id !== id) {
        return conflict(`Slug "${data.slug}" is already in use`);
      }
    }

    const result = await db
      .update(collections)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(collections.id, id));
    if (result.meta.changes === 0) return notFound();

    if (gameIds !== undefined) {
      await db.delete(gameCollections).where(eq(gameCollections.collectionId, id));
      if (gameIds.length > 0) {
        await db
          .insert(gameCollections)
          .values(gameIds.map((gameId, i) => ({ gameId, collectionId: id, sortOrder: i })));
      }
    }

    return ok({ id });
  } catch {
    return serverError();
  }
}

export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  try {
    const id = parseInt((await params).id, 10);
    if (isNaN(id)) return badRequest("Invalid ID");

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const result = await db.delete(collections).where(eq(collections.id, id));
    if (result.meta.changes === 0) return notFound();
    return noContent();
  } catch {
    return serverError();
  }
}
