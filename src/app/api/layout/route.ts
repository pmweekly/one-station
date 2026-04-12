import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { inArray, eq } from "drizzle-orm";
import { createDb } from "@/db";
import { layoutZones, layoutBlocks } from "@/db/schema";
import { ok, badRequest, serverError } from "@/lib/api";

// GET /api/layout?zones=footer,sidebar1,footer_copyright
// Returns enabled, sorted blocks for each requested zone.
export async function GET(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const url = new URL(request.url);

    const zonesParam = url.searchParams.get("zones");
    if (!zonesParam) return badRequest('Query param "zones" is required');

    const zoneKeys = zonesParam.split(",").map((k) => k.trim()).filter(Boolean);
    if (zoneKeys.length === 0) return badRequest("No valid zone keys provided");

    const zones = await db
      .select()
      .from(layoutZones)
      .where(inArray(layoutZones.zoneKey, zoneKeys));

    const zoneIds = zones.map((z) => z.id);
    const blocks =
      zoneIds.length > 0
        ? await db
            .select()
            .from(layoutBlocks)
            .where(
              eq(layoutBlocks.isEnabled, true),
            )
            .orderBy(layoutBlocks.sortOrder)
        : [];

    // Group blocks by zoneId
    const blocksByZoneId = blocks.reduce<Record<number, typeof blocks>>((acc, block) => {
      if (!acc[block.zoneId]) acc[block.zoneId] = [];
      acc[block.zoneId].push(block);
      return acc;
    }, {});

    const result: Record<string, typeof blocks> = {};
    for (const zone of zones) {
      result[zone.zoneKey] = blocksByZoneId[zone.id] ?? [];
    }
    // Return empty array for zones not found in DB
    for (const key of zoneKeys) {
      if (!(key in result)) result[key] = [];
    }

    return ok(result);
  } catch {
    return serverError();
  }
}
