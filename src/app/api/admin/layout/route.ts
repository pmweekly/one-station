import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, asc } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { layoutZones, layoutBlocks } from "@/db/schema";
import { ok, created, notFound, badRequest, serverError, parseBody } from "@/lib/api";

// GET /api/admin/layout — all zones with their blocks
export async function GET(_req: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const zones = await db.select().from(layoutZones);
    const blocks = await db
      .select()
      .from(layoutBlocks)
      .orderBy(asc(layoutBlocks.sortOrder));

    const blocksByZone = blocks.reduce<Record<number, typeof blocks>>((acc, b) => {
      if (!acc[b.zoneId]) acc[b.zoneId] = [];
      acc[b.zoneId].push(b);
      return acc;
    }, {});

    return ok(zones.map((z) => ({ ...z, blocks: blocksByZone[z.id] ?? [] })));
  } catch {
    return serverError();
  }
}
