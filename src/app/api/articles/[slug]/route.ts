import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, and } from "drizzle-orm";
import { createDb } from "@/db";
import { articles } from "@/db/schema";
import { ok, notFound, serverError } from "@/lib/api";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

// GET /api/articles/:slug — public
export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const { slug } = await params;
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const article = await db.query.articles.findFirst({
      where: and(eq(articles.slug, slug), eq(articles.status, "PUBLISHED")),
    });

    if (!article) return notFound("Article not found");
    return ok(article);
  } catch {
    return serverError();
  }
}
