import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { games } from "@/db/schema";
import { ok, notFound, badRequest, serverError, parseBody } from "@/lib/api";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const StatusSchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED", "UNPUBLISHED"]),
});

// PATCH /api/admin/games/:id/status
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const id = parseInt((await params).id, 10);
    if (isNaN(id)) return badRequest("Invalid ID");

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(StatusSchema, body);
    if (!parsed.success) return parsed.response;

    const result = await db
      .update(games)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(eq(games.id, id));

    if (result.meta.changes === 0) return notFound();
    return ok({ id, status: parsed.data.status });
  } catch {
    return serverError();
  }
}
