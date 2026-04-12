import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, desc } from "drizzle-orm";
import { createDb } from "@/db";
import { gameFeedbacks, games } from "@/db/schema";
import { paginatedOk, serverError, parsePagination } from "@/lib/api";

// GET /api/admin/feedback?page=1&pageSize=20&gameId=
export async function GET(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const { page, pageSize, offset } = parsePagination(request.url);

    const url = new URL(request.url);
    const gameIdParam = url.searchParams.get("gameId");

    const query = db
      .select({
        id: gameFeedbacks.id,
        gameId: gameFeedbacks.gameId,
        gameTitle: games.title,
        type: gameFeedbacks.type,
        content: gameFeedbacks.content,
        createdAt: gameFeedbacks.createdAt,
      })
      .from(gameFeedbacks)
      .leftJoin(games, eq(gameFeedbacks.gameId, games.id))
      .orderBy(desc(gameFeedbacks.createdAt))
      .limit(pageSize)
      .offset(offset);

    const countQuery = db
      .select({ count: gameFeedbacks.id })
      .from(gameFeedbacks);

    if (gameIdParam) {
      const gid = parseInt(gameIdParam, 10);
      query.where(eq(gameFeedbacks.gameId, gid));
      countQuery.where(eq(gameFeedbacks.gameId, gid));
    }

    const [rows, countRow] = await Promise.all([query, countQuery]);
    return paginatedOk(rows, countRow.length, page, pageSize);
  } catch {
    return serverError();
  }
}
