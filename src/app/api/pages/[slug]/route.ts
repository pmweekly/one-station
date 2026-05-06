import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { createDb } from "@/db";
import { pages } from "@/db/schema";
import { ok, notFound, serverError } from "@/lib/api";

// GET /api/pages/[slug]
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const { slug } = await params;
    const row = await db.select().from(pages).where(eq(pages.slug, slug)).get();
    if (!row || !row.isPublished) return notFound("page");
    return ok(row);
  } catch (e) {
    return serverError(e);
  }
}
