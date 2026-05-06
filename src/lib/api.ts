import { NextResponse } from "next/server";
import { ZodError, ZodType } from "zod";

// ─────────────────────────────────────────────
// Standard response helpers
// ─────────────────────────────────────────────

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function created<T>(data: T) {
  return NextResponse.json({ data }, { status: 201 });
}

export function noContent() {
  return new NextResponse(null, { status: 204 });
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function notFound(message = "Not found") {
  return NextResponse.json({ error: message }, { status: 404 });
}

export function conflict(message: string) {
  return NextResponse.json({ error: message }, { status: 409 });
}

export function serverError(message: unknown = "Internal server error") {
  const errorMessage =
    typeof message === "string"
      ? message
      : message instanceof Error
      ? message.message
      : "Internal server error";
  return NextResponse.json({ error: errorMessage }, { status: 500 });
}

export function paginatedOk<T>(
  data: T[],
  total: number,
  page: number,
  pageSize: number
) {
  return NextResponse.json({ data, total, page, pageSize });
}

// ─────────────────────────────────────────────
// Pagination helpers
// ─────────────────────────────────────────────

export function parsePagination(url: URL | string): { page: number; pageSize: number; offset: number } {
  if (typeof url === "string") url = new URL(url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10));
  const pageSize = Math.min(
    100,
    Math.max(1, parseInt(url.searchParams.get("pageSize") ?? "20", 10))
  );
  return { page, pageSize, offset: (page - 1) * pageSize };
}

// ─────────────────────────────────────────────
// Zod validation helper
// ─────────────────────────────────────────────

export function parseBody<T>(schema: ZodType<T>, data: unknown):
  | { success: true; data: T }
  | { success: false; response: NextResponse } {
  try {
    return { success: true, data: schema.parse(data) };
  } catch (e) {
    if (e instanceof ZodError) {
      const message = e.issues.map((err) => `${err.path.join(".")}: ${err.message}`).join("; ");
      return { success: false, response: badRequest(message) };
    }
    return { success: false, response: badRequest("Invalid request body") };
  }
}

// ─────────────────────────────────────────────
// Slug generator
// ─────────────────────────────────────────────

export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// ─────────────────────────────────────────────
// IP hashing (for rate limiting comments)
// Using Web Crypto API — compatible with Cloudflare Workers
// ─────────────────────────────────────────────

export async function hashIp(ip: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(ip + (process.env.IP_HASH_SALT ?? "one-station-salt"));
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ─────────────────────────────────────────────
// Get client IP from request headers
// ─────────────────────────────────────────────

export function getClientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}
