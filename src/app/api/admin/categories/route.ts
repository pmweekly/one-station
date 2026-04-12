import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, asc, desc, sql } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { categories, gameCategories } from "@/db/schema";
import {
  ok,
  created,
  badRequest,
  notFound,
  conflict,
  serverError,
  parseBody,
  generateSlug,
} from "@/lib/api";

const CategorySchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  icon: z.string().optional(),
  sortOrder: z.number().int().default(0),
});

// GET /api/admin/categories
export async function GET(_req: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const rows = await db
      .select()
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.name));

    return ok(rows);
  } catch {
    return serverError();
  }
}

// POST /api/admin/categories
export async function POST(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(CategorySchema, body);
    if (!parsed.success) return parsed.response;
    const { slug: inputSlug, ...data } = parsed.data;

    const slug = inputSlug?.trim() || generateSlug(data.name);

    const existing = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, slug))
      .limit(1);
    if (existing.length > 0) return conflict(`Slug "${slug}" already exists`);

    const [cat] = await db.insert(categories).values({ ...data, slug }).returning();
    return created({ id: cat.id, slug: cat.slug });
  } catch {
    return serverError();
  }
}
