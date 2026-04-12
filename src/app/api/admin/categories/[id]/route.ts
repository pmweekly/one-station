import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { categories } from "@/db/schema";
import { ok, noContent, notFound, conflict, badRequest, serverError, parseBody } from "@/lib/api";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const UpdateCategorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  slug: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  icon: z.string().optional(),
  sortOrder: z.number().int().optional(),
});

// PUT /api/admin/categories/:id
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const id = parseInt((await params).id, 10);
    if (isNaN(id)) return badRequest("Invalid ID");

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(UpdateCategorySchema, body);
    if (!parsed.success) return parsed.response;

    // Slug uniqueness check
    if (parsed.data.slug) {
      const slugConflict = await db
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.slug, parsed.data.slug))
        .limit(1);
      if (slugConflict.length > 0 && slugConflict[0].id !== id) {
        return conflict(`Slug "${parsed.data.slug}" is already in use`);
      }
    }

    const result = await db
      .update(categories)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(categories.id, id));

    if (result.meta.changes === 0) return notFound();
    return ok({ id });
  } catch {
    return serverError();
  }
}

// DELETE /api/admin/categories/:id
export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  try {
    const id = parseInt((await params).id, 10);
    if (isNaN(id)) return badRequest("Invalid ID");

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const result = await db.delete(categories).where(eq(categories.id, id));
    if (result.meta.changes === 0) return notFound();
    return noContent();
  } catch {
    return serverError();
  }
}
