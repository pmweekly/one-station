import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { articles } from "@/db/schema";
import { ok, noContent, notFound, conflict, badRequest, serverError, parseBody } from "@/lib/api";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const id = parseInt((await params).id, 10);
    if (isNaN(id)) return badRequest("Invalid ID");

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const article = await db.query.articles.findFirst({ where: eq(articles.id, id) });
    if (!article) return notFound();
    return ok(article);
  } catch {
    return serverError();
  }
}

const UpdateArticleSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  slug: z.string().min(1).max(200).optional(),
  summary: z.string().optional(),
  content: z.string().optional(),
  coverImage: z.string().optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
  metaTitle: z.string().max(200).optional(),
  metaDesc: z.string().max(500).optional(),
});

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const id = parseInt((await params).id, 10);
    if (isNaN(id)) return badRequest("Invalid ID");

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(UpdateArticleSchema, body);
    if (!parsed.success) return parsed.response;

    if (parsed.data.slug) {
      const slugConflict = await db
        .select({ id: articles.id })
        .from(articles)
        .where(eq(articles.slug, parsed.data.slug))
        .limit(1);
      if (slugConflict.length > 0 && slugConflict[0].id !== id) {
        return conflict(`Slug "${parsed.data.slug}" is already in use`);
      }
    }

    const updateData: Record<string, unknown> = { ...parsed.data, updatedAt: new Date() };
    if (parsed.data.status === "PUBLISHED") {
      const current = await db
        .select({ publishedAt: articles.publishedAt })
        .from(articles)
        .where(eq(articles.id, id))
        .limit(1);
      if (!current[0]?.publishedAt) {
        updateData.publishedAt = new Date();
      }
    }

    const result = await db.update(articles).set(updateData).where(eq(articles.id, id));
    if (result.meta.changes === 0) return notFound();
    return ok({ id });
  } catch {
    return serverError();
  }
}

export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  try {
    const id = parseInt((await params).id, 10);
    if (isNaN(id)) return badRequest("Invalid ID");

    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const result = await db.delete(articles).where(eq(articles.id, id));
    if (result.meta.changes === 0) return notFound();
    return noContent();
  } catch {
    return serverError();
  }
}
