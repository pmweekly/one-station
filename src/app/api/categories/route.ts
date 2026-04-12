import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, asc } from "drizzle-orm";
import { createDb } from "@/db";
import { categories } from "@/db/schema";
import { ok, serverError } from "@/lib/api";

// GET /api/categories — public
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
