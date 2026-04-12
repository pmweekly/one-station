import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { siteSettings } from "@/db/schema";
import { ok, serverError, badRequest, parseBody } from "@/lib/api";

const UpdateSettingsSchema = z.record(z.string(), z.string());

// GET /api/admin/settings — all site settings
export async function GET() {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const rows = await db.select().from(siteSettings);
    const result: Record<string, string> = {};
    for (const row of rows) result[row.key] = row.value;
    return ok(result);
  } catch {
    return serverError();
  }
}

// PUT /api/admin/settings — batch upsert { key: value, ... }
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(UpdateSettingsSchema, body);
    if (!parsed.success) return badRequest("Invalid settings payload");

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const entries = Object.entries(parsed.data);
    if (entries.length === 0) return ok({});

    await Promise.all(
      entries.map(([key, value]) =>
        db
          .insert(siteSettings)
          .values({ key, value, updatedAt: new Date() })
          .onConflictDoUpdate({ target: siteSettings.key, set: { value, updatedAt: new Date() } })
      )
    );

    return ok({ updated: entries.length });
  } catch {
    return serverError();
  }
}
