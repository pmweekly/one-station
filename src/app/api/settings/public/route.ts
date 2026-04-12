import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { inArray } from "drizzle-orm";
import { createDb } from "@/db";
import { siteSettings } from "@/db/schema";
import { ok, serverError } from "@/lib/api";

const PUBLIC_KEYS = [
  "site_name",
  "site_description",
  "site_logo",
  "site_favicon",
  "site_language",
];

// GET /api/settings/public — public-facing settings only
export async function GET(_req: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const rows = await db
      .select()
      .from(siteSettings)
      .where(inArray(siteSettings.key, PUBLIC_KEYS));

    const settings = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    return ok(settings);
  } catch {
    return serverError();
  }
}
