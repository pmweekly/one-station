import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { createDb } from "@/db";
import { comments } from "@/db/schema";
import { ok, noContent, notFound, serverError } from "@/lib/api";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// PATCH /api/admin/comments/:id/hide
export async function PATCH(_req: NextRequest, { params }: RouteParams) {
  try {
    const id = parseInt((await params).id, 10);
    if (isNaN(id)) return notFound();

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const url = new URL(_req.url);
    const isNowHidden = url.pathname.endsWith("/hide");

    const result = await db
      .update(comments)
      .set({ isHidden: isNowHidden })
      .where(eq(comments.id, id));

    if (result.meta.changes === 0) return notFound();
    return ok({ id, isHidden: isNowHidden });
  } catch {
    return serverError();
  }
}

// DELETE /api/admin/comments/:id
export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  try {
    const id = parseInt((await params).id, 10);
    if (isNaN(id)) return notFound();

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const result = await db.delete(comments).where(eq(comments.id, id));
    if (result.meta.changes === 0) return notFound();
    return noContent();
  } catch {
    return serverError();
  }
}
