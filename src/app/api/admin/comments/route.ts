import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, desc, and } from "drizzle-orm";
import { createDb } from "@/db";
import { comments } from "@/db/schema";
import { ok, paginatedOk, notFound, serverError, parsePagination } from "@/lib/api";

// GET /api/admin/comments?page=1&pageSize=20&gameId=&hidden=
export async function GET(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const { page, pageSize, offset } = parsePagination(request.url);

    const url = new URL(request.url);
    const gameIdParam = url.searchParams.get("gameId");
    const hiddenParam = url.searchParams.get("hidden"); // "true" | "false" | null (all)

    const conditions = [];
    if (gameIdParam) conditions.push(eq(comments.gameId, parseInt(gameIdParam, 10)));
    if (hiddenParam === "true") conditions.push(eq(comments.isHidden, true));
    if (hiddenParam === "false") conditions.push(eq(comments.isHidden, false));

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, countRow] = await Promise.all([
      db
        .select()
        .from(comments)
        .where(where)
        .orderBy(desc(comments.createdAt))
        .limit(pageSize)
        .offset(offset),
      db
        .select({ count: comments.id })
        .from(comments)
        .where(where),
    ]);

    return paginatedOk(rows, countRow.length, page, pageSize);
  } catch {
    return serverError();
  }
}
