import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import {
  generatePresignedUploadUrl,
  generateImageKey,
  isAllowedImageType,
  getGameAssetsPrefix,
} from "@/lib/r2";
import { ok, badRequest, serverError } from "@/lib/api";

/**
 * GET /api/upload/presign?type=image&contentType=image/jpeg
 * GET /api/upload/presign?type=game&slug=my-game&contentType=application/zip
 *
 * Returns a short-lived (5 min) presigned R2 PUT URL.
 * The client uploads the file directly to R2 — no file bytes pass through the Worker.
 */
export async function GET(request: NextRequest) {
  try {
    const { env } = await getCloudflareContext();
    const url = new URL(request.url);
    const type = url.searchParams.get("type");
    const contentType = url.searchParams.get("contentType") ?? "";

    if (type === "image") {
      if (!isAllowedImageType(contentType)) {
        return badRequest(`Content type "${contentType}" is not allowed for images.`);
      }
      const key = generateImageKey(contentType);
      const presignedUrl = await generatePresignedUploadUrl(env, key, contentType);
      return ok({ presignedUrl, key });
    }

    if (type === "game") {
      const slug = url.searchParams.get("slug");
      if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
        return badRequest("A valid game slug is required for game uploads.");
      }
      if (contentType !== "application/zip" && contentType !== "application/x-zip-compressed") {
        return badRequest("Only ZIP files are accepted for game uploads.");
      }
      const key = `${getGameAssetsPrefix(slug)}game.zip`;
      const presignedUrl = await generatePresignedUploadUrl(env, key, contentType);
      return ok({ presignedUrl, key });
    }

    return badRequest('Query param "type" must be "image" or "game".');
  } catch {
    return serverError();
  }
}
