import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { inArray } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { games } from "@/db/schema";
import { ok, serverError, parseBody } from "@/lib/api";

const BatchStatusSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1),
  status: z.enum(["DRAFT", "PUBLISHED", "UNPUBLISHED"]),
});

// PATCH /api/admin/games/batch-status
export async function PATCH(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(BatchStatusSchema, body);
    if (!parsed.success) return parsed.response;
    const { ids, status } = parsed.data;

    await db
      .update(games)
      .set({ status, updatedAt: new Date() })
      .where(inArray(games.id, ids));

    return ok({ updated: ids.length });
  } catch {
    return serverError();
  }
}
