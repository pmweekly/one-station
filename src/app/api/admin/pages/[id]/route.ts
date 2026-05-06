import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { pages } from "@/db/schema";
import { ok, notFound, conflict, serverError, parseBody } from "@/lib/api";

const UpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  slug: z.string().min(1).max(200).optional(),
  content: z.string().optional(),
  sortOrder: z.number().int().optional(),
  isPublished: z.boolean().optional(),
  metaTitle: z.string().max(200).optional().nullable(),
  metaDesc: z.string().max(500).optional().nullable(),
});

// GET /api/admin/pages/[id]
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const { id } = await params;
    const row = await db.select().from(pages).where(eq(pages.id, Number(id))).get();
    if (!row) return notFound("page");
    return ok(row);
  } catch (e) {
    return serverError(e);
  }
}

// PATCH /api/admin/pages/[id]
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const { id } = await params;
    const json = await request.json().catch(() => ({}));
    const body = parseBody(UpdateSchema, json);
    if (!body.success) return body.response;

    const { slug, ...rest } = body.data;
    if (slug) {
      const existing = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, slug)).get();
      if (existing && existing.id !== Number(id)) return conflict("slug");
    }

    const [updated] = await db.update(pages).set({ ...rest, ...(slug ? { slug } : {}), updatedAt: new Date() }).where(eq(pages.id, Number(id))).returning();
    if (!updated) return notFound("page");
    return ok(updated);
  } catch (e) {
    return serverError(e);
  }
}

// DELETE /api/admin/pages/[id]
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const { id } = await params;
    await db.delete(pages).where(eq(pages.id, Number(id)));
    return ok({ deleted: true });
  } catch (e) {
    return serverError(e);
  }
}
