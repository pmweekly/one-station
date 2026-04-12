import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, asc } from "drizzle-orm";
import { createDb } from "@/db";
import { collections } from "@/db/schema";
import { ok, serverError } from "@/lib/api";

// GET /api/collections — public
export async function GET(_req: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const rows = await db
      .select()
      .from(collections)
      .orderBy(asc(collections.sortOrder), asc(collections.name));

    return ok(rows);
  } catch {
    return serverError();
  }
}
