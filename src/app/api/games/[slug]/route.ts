import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, and } from "drizzle-orm";
import { createDb } from "@/db";
import { games, gameCategories, gameCollections, categories, collections } from "@/db/schema";
import { ok, notFound, noContent, serverError } from "@/lib/api";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

// GET /api/games/:slug — public
export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const { slug } = await params;
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const game = await db.query.games.findFirst({
      where: and(eq(games.slug, slug), eq(games.status, "PUBLISHED")),
      with: {
        categories: {
          with: { category: { columns: { id: true, name: true, slug: true } } },
        },
        collections: {
          with: { collection: { columns: { id: true, name: true, slug: true } } },
        },
      },
    });

    if (!game) return notFound("Game not found");

    const formatted = {
      ...game,
      tags: (() => {
        try {
          return JSON.parse(game.tags ?? "[]");
        } catch {
          return [];
        }
      })(),
      categories: game.categories.map((gc) => gc.category),
      collections: game.collections.map((gc) => gc.collection),
    };

    return ok(formatted);
  } catch {
    return serverError();
  }
}
