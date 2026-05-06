import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { pages } from "@/db/schema";
import { ok, created, paginatedOk, conflict, serverError, parsePagination, parseBody, generateSlug } from "@/lib/api";

const PageSchema = z.object({
  title: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).optional(),
  content: z.string().default(""),
  sortOrder: z.number().int().default(0),
  isPublished: z.boolean().default(true),
  metaTitle: z.string().max(200).optional(),
  metaDesc: z.string().max(500).optional(),
});

// GET /api/admin/pages
export async function GET(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const url = new URL(request.url);
    const { page, pageSize, offset } = parsePagination(url);

    const [rows, countResult] = await Promise.all([
      db.select().from(pages).orderBy(pages.sortOrder, desc(pages.createdAt)).limit(pageSize).offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(pages),
    ]);

    return paginatedOk(rows, countResult[0].count, page, pageSize);
  } catch (e) {
    return serverError(e);
  }
}

// POST /api/admin/pages
export async function POST(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const json = await request.json().catch(() => ({}));
    const body = parseBody(PageSchema, json);
    if (!body.success) return body.response;

    const { title, slug: rawSlug, content, sortOrder, isPublished, metaTitle, metaDesc } = body.data;
    const slug = rawSlug ?? generateSlug(title);

    const existing = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, slug)).get();
    if (existing) return conflict("slug");

    const now = new Date();
    const [row] = await db.insert(pages).values({ title, slug, content, sortOrder, isPublished, metaTitle, metaDesc, createdAt: now, updatedAt: now }).returning();
    return created(row);
  } catch (e) {
    return serverError(e);
  }
}
