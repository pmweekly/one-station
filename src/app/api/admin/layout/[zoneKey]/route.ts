import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, asc } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { layoutZones, layoutBlocks } from "@/db/schema";
import { ok, created, notFound, serverError, parseBody } from "@/lib/api";

interface RouteParams {
  params: Promise<{ zoneKey: string }>;
}

// GET /api/admin/layout/:zoneKey
export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const { zoneKey } = await params;
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const zone = await db.query.layoutZones.findFirst({
      where: eq(layoutZones.zoneKey, zoneKey),
    });
    if (!zone) return notFound(`Zone "${zoneKey}" not found`);

    const blocks = await db
      .select()
      .from(layoutBlocks)
      .where(eq(layoutBlocks.zoneId, zone.id))
      .orderBy(asc(layoutBlocks.sortOrder));

    return ok({ ...zone, blocks });
  } catch {
    return serverError();
  }
}

const BlockSchema = z.object({
  type: z.enum(["HTML", "PARAGRAPH", "HEADING", "BANNER_AD", "URL_LINK", "GAME_LIST"]),
  content: z.string().default("{}"),
  sortOrder: z.number().int().default(0),
});

// POST /api/admin/layout/:zoneKey/blocks — add a block to a zone
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { zoneKey } = await params;
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const zone = await db.query.layoutZones.findFirst({
      where: eq(layoutZones.zoneKey, zoneKey),
    });
    if (!zone) return notFound(`Zone "${zoneKey}" not found`);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(BlockSchema, body);
    if (!parsed.success) return parsed.response;

    const [block] = await db
      .insert(layoutBlocks)
      .values({ zoneId: zone.id, ...parsed.data })
      .returning();

    return created(block);
  } catch {
    return serverError();
  }
}
