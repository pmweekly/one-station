import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { layoutBlocks } from "@/db/schema";
import { ok, serverError, parseBody } from "@/lib/api";

interface RouteParams {
  params: Promise<{ zoneKey: string }>;
}

const ReorderSchema = z.object({
  blockIds: z.array(z.number().int().positive()).min(1),
});

// PATCH /api/admin/layout/:zoneKey/reorder
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(ReorderSchema, body);
    if (!parsed.success) return parsed.response;

    await Promise.all(
      parsed.data.blockIds.map((id, index) =>
        db
          .update(layoutBlocks)
          .set({ sortOrder: index, updatedAt: new Date() })
          .where(eq(layoutBlocks.id, id))
      )
    );

    return ok({ reordered: parsed.data.blockIds.length });
  } catch {
    return serverError();
  }
}
