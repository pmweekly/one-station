import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, asc } from "drizzle-orm";
import { createDb } from "@/db";
import { pages } from "@/db/schema";
import { ok, notFound, serverError } from "@/lib/api";

// GET /api/pages — list all published pages (for footer)
export async function GET() {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const rows = await db
      .select({ id: pages.id, title: pages.title, slug: pages.slug, sortOrder: pages.sortOrder })
      .from(pages)
      .where(eq(pages.isPublished, true))
      .orderBy(asc(pages.sortOrder));
    return ok(rows);
  } catch (e) {
    return serverError(e);
  }
}
