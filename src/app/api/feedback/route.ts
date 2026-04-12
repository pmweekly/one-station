import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";
import { createDb } from "@/db";
import { gameFeedbacks } from "@/db/schema";
import { created, serverError, parseBody } from "@/lib/api";

const FeedbackSchema = z.object({
  gameId: z.number().int().positive(),
  type: z.enum(["BROKEN", "SLOW", "WRONG_COVER", "OTHER"]),
  content: z.string().max(500).optional(),
});

// POST /api/feedback — public
export async function POST(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const db = createDb(env.DB);

    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(FeedbackSchema, body);
    if (!parsed.success) return parsed.response;
    const { gameId, type, content } = parsed.data;

    const [inserted] = await db
      .insert(gameFeedbacks)
      .values({ gameId, type, content })
      .returning({ id: gameFeedbacks.id });

    return created({ id: inserted.id });
  } catch {
    return serverError();
  }
}
