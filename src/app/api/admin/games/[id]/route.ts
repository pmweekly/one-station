import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { games, gameCategories, gameCollections } from "@/db/schema";
import {
  ok,
  noContent,
  notFound,
  conflict,
  badRequest,
  serverError,
  parseBody,
  generateSlug,
} from "@/lib/api";

interface RouteParams {
  params: Promise<{ id: string }>;
}

function parseId(idStr: string) {
  const id = parseInt(idStr, 10);
  return isNaN(id) ? null : id;
}

// GET /api/admin/games/:id
export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const id = parseId((await params).id);
    if (!id) return badRequest("Invalid ID");

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const game = await db.query.games.findFirst({
      where: eq(games.id, id),
      with: {
        categories: { with: { category: true } },
        collections: { with: { collection: true } },
      },
    });

    if (!game) return notFound();
    return ok(game);
  } catch {
    return serverError();
  }
}

const UpdateGameSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  slug: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  coverImage: z.string().optional(),
  gameType: z.enum(["URL", "FILE"]).optional(),
  gameUrl: z.string().optional(),
  entryFile: z.string().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "UNPUBLISHED"]).optional(),
  tags: z.array(z.string()).optional(),
  screenshots: z.array(z.string()).optional(),
  categoryIds: z.array(z.number().int().positive()).optional(),
  collectionIds: z.array(z.number().int().positive()).optional(),
  metaTitle: z.string().max(200).optional(),
  metaDesc: z.string().max(500).optional(),
});

// PUT /api/admin/games/:id
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const id = parseId((await params).id);
    if (!id) return badRequest("Invalid ID");

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(UpdateGameSchema, body);
    if (!parsed.success) return parsed.response;
    const { categoryIds, collectionIds, tags, screenshots, slug: inputSlug, ...data } = parsed.data;

    // Check game exists
    const existing = await db.select({ id: games.id }).from(games).where(eq(games.id, id)).limit(1);
    if (existing.length === 0) return notFound();

    // Slug uniqueness check if slug is being changed
    if (inputSlug) {
      const slugConflict = await db
        .select({ id: games.id })
        .from(games)
        .where(eq(games.slug, inputSlug))
        .limit(1);
      if (slugConflict.length > 0 && slugConflict[0].id !== id) {
        return conflict(`Slug "${inputSlug}" is already in use`);
      }
    }

    const updateData: Record<string, unknown> = { ...data };
    if (inputSlug) updateData.slug = inputSlug;
    if (tags !== undefined) updateData.tags = JSON.stringify(tags);
    if (screenshots !== undefined) updateData.screenshots = JSON.stringify(screenshots);
    updateData.updatedAt = new Date();

    await db.update(games).set(updateData).where(eq(games.id, id));

    // Update category associations if provided
    if (categoryIds !== undefined) {
      await db.delete(gameCategories).where(eq(gameCategories.gameId, id));
      if (categoryIds.length > 0) {
        await db
          .insert(gameCategories)
          .values(categoryIds.map((categoryId) => ({ gameId: id, categoryId })));
      }
    }

    // Update collection associations if provided
    if (collectionIds !== undefined) {
      await db.delete(gameCollections).where(eq(gameCollections.gameId, id));
      if (collectionIds.length > 0) {
        await db
          .insert(gameCollections)
          .values(collectionIds.map((collectionId, i) => ({ gameId: id, collectionId, sortOrder: i })));
      }
    }

    return ok({ id });
  } catch {
    return serverError();
  }
}

// DELETE /api/admin/games/:id
export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  try {
    const id = parseId((await params).id);
    if (!id) return badRequest("Invalid ID");

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const result = await db.delete(games).where(eq(games.id, id));
    if (result.meta.changes === 0) return notFound();

    return noContent();
  } catch {
    return serverError();
  }
}
