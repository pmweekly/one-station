import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { categories } from "@/db/schema";
import { ok, serverError, parseBody } from "@/lib/api";

const ReorderSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1),
});

// PATCH /api/admin/categories/reorder
export async function PATCH(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(ReorderSchema, body);
    if (!parsed.success) return parsed.response;

    // Update sortOrder for each category
    await Promise.all(
      parsed.data.ids.map((id, index) =>
        db.update(categories).set({ sortOrder: index }).where(eq(categories.id, id))
      )
    );

    return ok({ reordered: parsed.data.ids.length });
  } catch {
    return serverError();
  }
}
