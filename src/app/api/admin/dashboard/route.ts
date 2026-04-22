import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { desc, eq, sql, inArray } from "drizzle-orm";
import { createDb } from "@/db";
import {
  games,
  comments,
  articles,
  gameFeedbacks,
} from "@/db/schema";
import { ok, serverError } from "@/lib/api";

// GET /api/admin/dashboard
export async function GET(_req: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const [
      totalGamesResult,
      publishedGamesResult,
      totalCommentsResult,
      totalArticlesResult,
      totalFeedbacksResult,
      recentComments,
      recentFeedbacks,
      topGames,
    ] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(games),
      db.select({ count: sql<number>`count(*)` }).from(games).where(eq(games.status, "PUBLISHED")),
      db.select({ count: sql<number>`count(*)` }).from(comments),
      db.select({ count: sql<number>`count(*)` }).from(articles),
      db.select({ count: sql<number>`count(*)` }).from(gameFeedbacks),

      // 10 most recent comments
      db
        .select({
          id: comments.id,
          gameId: comments.gameId,
          nickname: comments.nickname,
          content: comments.content,
          createdAt: comments.createdAt,
        })
        .from(comments)
        .orderBy(desc(comments.createdAt))
        .limit(10),

      // 10 most recent feedbacks
      db
        .select({
          id: gameFeedbacks.id,
          gameId: gameFeedbacks.gameId,
          type: gameFeedbacks.type,
          content: gameFeedbacks.content,
          createdAt: gameFeedbacks.createdAt,
        })
        .from(gameFeedbacks)
        .orderBy(desc(gameFeedbacks.createdAt))
        .limit(10),

      // top 10 games by play count
      db
        .select({
          id: games.id,
          title: games.title,
          slug: games.slug,
          coverImage: games.coverImage,
          playCount: games.playCount,
          status: games.status,
        })
        .from(games)
        .orderBy(desc(games.playCount))
        .limit(10),
    ]);

    // Enrich recent comments with game titles
    const commentGameIds = [...new Set(recentComments.map((c) => c.gameId))];
    const commentGames =
      commentGameIds.length > 0
        ? await db
            .select({ id: games.id, title: games.title, slug: games.slug })
            .from(games)
            .where(inArray(games.id, commentGameIds))
        : [];
    const gameMap = Object.fromEntries(commentGames.map((g) => [g.id, g]));

    // Enrich feedbacks with game titles
    const feedbackGameIds = [...new Set(recentFeedbacks.map((f) => f.gameId))];
    const feedbackGames =
      feedbackGameIds.length > 0
        ? await db
            .select({ id: games.id, title: games.title, slug: games.slug })
            .from(games)
            .where(inArray(games.id, feedbackGameIds))
        : [];
    const feedbackGameMap = Object.fromEntries(feedbackGames.map((g) => [g.id, g]));

    const totalGames = totalGamesResult[0]?.count ?? 0;
    const publishedGames = publishedGamesResult[0]?.count ?? 0;

    return ok({
      totalGames,
      publishedGames,
      draftGames: totalGames - publishedGames,
      totalCategories: 0,
      totalCollections: 0,
      totalComments: totalCommentsResult[0]?.count ?? 0,
      totalArticles: totalArticlesResult[0]?.count ?? 0,
      totalFeedbacks: totalFeedbacksResult[0]?.count ?? 0,
      recentComments: recentComments.map((c) => ({
        id: c.id,
        gameId: c.gameId,
        nickname: c.nickname,
        content: c.content,
        createdAt: c.createdAt,
      })),
      recentFeedbacks: recentFeedbacks.map((f) => ({
        id: f.id,
        type: f.type,
        content: f.content,
        gameTitle: feedbackGameMap[f.gameId]?.title ?? null,
      })),
      topGames,
    });
  } catch {
    return serverError();
  }
}
