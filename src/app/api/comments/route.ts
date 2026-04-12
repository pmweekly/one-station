import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, and, desc, sql } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "@/db";
import { comments } from "@/db/schema";
import {
  ok,
  paginatedOk,
  created,
  badRequest,
  serverError,
  parsePagination,
  parseBody,
  hashIp,
  getClientIp,
} from "@/lib/api";

// GET /api/comments?gameId=1 — public
export async function GET(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);
    const url = new URL(request.url);
    const { page, pageSize, offset } = parsePagination(url);

    const gameIdStr = url.searchParams.get("gameId");
    if (!gameIdStr) return badRequest("gameId is required");
    const gameId = parseInt(gameIdStr, 10);
    if (isNaN(gameId)) return badRequest("gameId must be a number");

    const where = and(eq(comments.gameId, gameId), eq(comments.isHidden, false));

    const [rows, countResult] = await Promise.all([
      db
        .select({
          id: comments.id,
          nickname: comments.nickname,
          content: comments.content,
          createdAt: comments.createdAt,
        })
        .from(comments)
        .where(where)
        .orderBy(desc(comments.createdAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(comments).where(where),
    ]);

    return paginatedOk(rows, countResult[0]?.count ?? 0, page, pageSize);
  } catch {
    return serverError();
  }
}

const CommentSchema = z.object({
  gameId: z.number().int().positive(),
  nickname: z.string().min(1).max(30),
  content: z.string().min(1).max(500),
});

// POST /api/comments — public
export async function POST(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(CommentSchema, body);
    if (!parsed.success) return parsed.response;
    const { gameId, nickname, content } = parsed.data;

    const ip = getClientIp(request);
    const ipHash = await hashIp(ip);

    // Simple rate limit: count comments from this IP in the last 60 seconds
    const oneMinuteAgo = Math.floor(Date.now() / 1000) - 60;
    const recent = await db
      .select({ count: sql<number>`count(*)` })
      .from(comments)
      .where(
        and(
          eq(comments.ipHash, ipHash),
          sql`created_at > ${oneMinuteAgo}`
        )
      );

    if ((recent[0]?.count ?? 0) >= 3) {
      return badRequest("Too many comments. Please wait before commenting again.");
    }

    const [inserted] = await db
      .insert(comments)
      .values({ gameId, nickname, content, ipHash })
      .returning({ id: comments.id });

    return created({ id: inserted.id });
  } catch {
    return serverError();
  }
}
