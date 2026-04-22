import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { createDb } from "@/db";
import { games, siteSettings } from "@/db/schema";
import { ok, notFound, serverError } from "@/lib/api";

const HOMEPAGE_GAME_KEY = "homepage_game_slug";

// PATCH /api/admin/games/[id]/homepage — toggle homepage game
export async function PATCH(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const gameId = parseInt(id, 10);
    if (isNaN(gameId)) return notFound("Game not found");

    const { env } = await getCloudflareContext({ async: true });
    const db = createDb(env.DB);

    const [game] = await db
      .select({ id: games.id, slug: games.slug })
      .from(games)
      .where(eq(games.id, gameId))
      .limit(1);
    if (!game) return notFound("Game not found");

    // Check current homepage_game_slug
    const [current] = await db
      .select({ value: siteSettings.value })
      .from(siteSettings)
      .where(eq(siteSettings.key, HOMEPAGE_GAME_KEY))
      .limit(1);

    const isCurrentlySet = current?.value === game.slug;

    if (isCurrentlySet) {
      // Turn off: delete or clear the setting
      await db
        .delete(siteSettings)
        .where(eq(siteSettings.key, HOMEPAGE_GAME_KEY));
      return ok({ enabled: false, slug: null });
    } else {
      // Turn on: upsert with this game's slug (automatically replaces any existing)
      await db
        .insert(siteSettings)
        .values({ key: HOMEPAGE_GAME_KEY, value: game.slug, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: siteSettings.key,
          set: { value: game.slug, updatedAt: new Date() },
        });
      return ok({ enabled: true, slug: game.slug });
    }
  } catch {
    return serverError();
  }
}

// GET /api/admin/games/[id]/homepage — check status for this game
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const gameId = parseInt(id, 10);
    if (isNaN(gameId)) return notFound("Game not found");

    const { env } = await getCloudflareContext({ async: true });
    const db = createDb(env.DB);

    const [game] = await db
      .select({ slug: games.slug })
      .from(games)
      .where(eq(games.id, gameId))
      .limit(1);
    if (!game) return notFound("Game not found");

    const [current] = await db
      .select({ value: siteSettings.value })
      .from(siteSettings)
      .where(eq(siteSettings.key, HOMEPAGE_GAME_KEY))
      .limit(1);

    return ok({ enabled: current?.value === game.slug });
  } catch {
    return serverError();
  }
}
