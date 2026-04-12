import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { layoutBlocks } from "@/db/schema";
import { ok, noContent, notFound, badRequest, serverError, parseBody } from "@/lib/api";

interface RouteParams {
  params: Promise<{ blockId: string }>;
}

const UpdateBlockSchema = z.object({
  type: z.enum(["HTML", "PARAGRAPH", "HEADING", "BANNER_AD", "URL_LINK", "GAME_LIST"]).optional(),
  content: z.string().optional(),
  sortOrder: z.number().int().optional(),
  isEnabled: z.boolean().optional(),
});

// PUT /api/admin/layout/blocks/:blockId
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const id = parseInt((await params).blockId, 10);
    if (isNaN(id)) return badRequest("Invalid block ID");

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(UpdateBlockSchema, body);
    if (!parsed.success) return parsed.response;

    const result = await db
      .update(layoutBlocks)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(layoutBlocks.id, id));

    if (result.meta.changes === 0) return notFound();
    return ok({ id });
  } catch {
    return serverError();
  }
}

// PATCH /api/admin/layout/blocks/:blockId/toggle — flip isEnabled
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const id = parseInt((await params).blockId, 10);
    if (isNaN(id)) return badRequest("Invalid block ID");

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const block = await db.query.layoutBlocks.findFirst({
      where: eq(layoutBlocks.id, id),
      columns: { id: true, isEnabled: true },
    });
    if (!block) return notFound();

    await db
      .update(layoutBlocks)
      .set({ isEnabled: !block.isEnabled, updatedAt: new Date() })
      .where(eq(layoutBlocks.id, id));

    return ok({ id, isEnabled: !block.isEnabled });
  } catch {
    return serverError();
  }
}

// DELETE /api/admin/layout/blocks/:blockId
export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  try {
    const id = parseInt((await params).blockId, 10);
    if (isNaN(id)) return badRequest("Invalid block ID");

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const result = await db.delete(layoutBlocks).where(eq(layoutBlocks.id, id));
    if (result.meta.changes === 0) return notFound();
    return noContent();
  } catch {
    return serverError();
  }
}
