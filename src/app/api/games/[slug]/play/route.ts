import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, sql } from "drizzle-orm";
import { createDb } from "@/db";
import { games } from "@/db/schema";
import { noContent, notFound, serverError } from "@/lib/api";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

// POST /api/games/:slug/play — increments playCount
export async function POST(_req: NextRequest, { params }: RouteParams) {
  try {
    const { slug } = await params;
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const result = await db
      .update(games)
      .set({ playCount: sql`play_count + 1` })
      .where(eq(games.slug, slug));

    if (result.meta.changes === 0) return notFound();
    return noContent();
  } catch {
    return serverError();
  }
}
