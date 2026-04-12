import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

export type DrizzleDB = ReturnType<typeof createDb>;

/**
 * Creates a Drizzle database instance bound to a Cloudflare D1 database.
 * Call this per-request using the Cloudflare env binding.
 *
 * Usage in a Route Handler (App Router):
 *   import { getCloudflareContext } from "@opennextjs/cloudflare";
 *   const { env } = await getCloudflareContext();
 *   const db = createDb(env.DB);
 */
export function createDb(d1: D1Database) {
  return drizzle(d1, { schema });
}
