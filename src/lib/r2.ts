import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Allowed MIME types for media uploads
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/x-icon",
  "image/vnd.microsoft.icon",
];

const ALLOWED_GAME_FILE_EXTENSIONS = new Set([
  "html", "js", "mjs", "css", "png", "jpg", "jpeg", "gif",
  "svg", "webp", "wasm", "woff", "woff2", "ttf", "otf",
  "mp3", "ogg", "wav", "json", "xml", "txt", "ico",
]);

/**
 * Creates an S3 client pointed at Cloudflare R2.
 * Credentials are loaded from environment variables / Cloudflare secrets.
 */
function createR2Client(env: CloudflareEnv) {
  return new S3Client({
    region: "auto",
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    },
  });
}

/**
 * Generates a presigned PUT URL for direct browser-to-R2 upload.
 * The client uploads directly — the Worker never touches the file bytes.
 *
 * @param env - Cloudflare environment bindings
 * @param key - R2 object key (e.g. "images/uuid.webp")
 * @param contentType - MIME type of the file
 * @param expiresIn - URL validity in seconds (default: 5 minutes)
 */
export async function generatePresignedUploadUrl(
  env: CloudflareEnv,
  key: string,
  contentType: string,
  expiresIn = 300
): Promise<string> {
  const client = createR2Client(env);
  const command = new PutObjectCommand({
    Bucket: env.R2_BUCKET_NAME,
    Key: key,
    ContentType: contentType,
  });
  return getSignedUrl(client, command, { expiresIn });
}

/**
 * Returns the public-facing URL for an R2 object.
 * Requires the R2 bucket to have public access enabled (custom domain or r2.dev).
 */
export function getR2PublicUrl(env: CloudflareEnv, key: string): string {
  const base = env.R2_PUBLIC_BASE_URL.replace(/\/$/, "");
  return `${base}/${key}`;
}

/**
 * Deletes an object from R2 by key.
 * Used when a game or media asset is permanently deleted.
 */
export async function deleteR2Object(env: CloudflareEnv, key: string): Promise<void> {
  const client = createR2Client(env);
  await client.send(
    new DeleteObjectCommand({
      Bucket: env.R2_BUCKET_NAME,
      Key: key,
    })
  );
}

/**
 * Extracts the R2 key from a full public URL.
 * e.g. "https://pub-xxx.r2.dev/images/foo.jpg" → "images/foo.jpg"
 */
export function extractR2Key(env: CloudflareEnv, publicUrl: string): string | null {
  const base = env.R2_PUBLIC_BASE_URL.replace(/\/$/, "");
  if (!publicUrl.startsWith(base)) return null;
  return publicUrl.slice(base.length + 1);
}

/**
 * Validates that a content type is in the allowed image list.
 */
export function isAllowedImageType(contentType: string): boolean {
  return ALLOWED_IMAGE_TYPES.includes(contentType.toLowerCase());
}

/**
 * Validates that a file extension is allowed for game assets.
 * Used client-side or during ZIP manifest validation.
 */
export function isAllowedGameFileExtension(filename: string): boolean {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return ALLOWED_GAME_FILE_EXTENSIONS.has(ext);
}

/**
 * Generates a unique R2 key for an image upload.
 * Format: images/{uuid}.{ext}
 */
export function generateImageKey(contentType: string): string {
  const ext = contentType.split("/")[1]?.replace("vnd.microsoft.icon", "ico") ?? "bin";
  const uuid = crypto.randomUUID();
  return `images/${uuid}.${ext}`;
}

/**
 * Generates the base R2 key prefix for a game's file assets.
 * Format: games/{slug}/
 */
export function getGameAssetsPrefix(slug: string): string {
  return `games/${slug}/`;
}
