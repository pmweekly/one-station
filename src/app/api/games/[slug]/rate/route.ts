import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { games } from "@/db/schema";
import { ok, notFound, serverError, parseBody } from "@/lib/api";

const RateSchema = z.object({
  stars: z.number().int().min(1).max(5),
});

interface RouteParams {
  params: Promise<{ slug: string }>;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { slug } = await params;
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(RateSchema, body);
    if (!parsed.success) return parsed.response;
    const { stars } = parsed.data;

    const rows = await db
      .select({ id: games.id, rating: games.rating, ratingCount: games.ratingCount })
      .from(games)
      .where(and(eq(games.slug, slug), eq(games.status, "PUBLISHED")))
      .limit(1);

    if (!rows[0]) return notFound("Game not found");

    const { id, rating, ratingCount } = rows[0];
    const newCount = ratingCount + 1;
    const newRating = Math.round(((rating * ratingCount + stars) / newCount) * 10) / 10;

    await db
      .update(games)
      .set({ rating: newRating, ratingCount: newCount, updatedAt: new Date() })
      .where(eq(games.id, id));

    return ok({ rating: newRating, ratingCount: newCount });
  } catch (e) {
    return serverError(e);
  }
}
