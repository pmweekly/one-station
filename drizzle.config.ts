import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema.ts",
  out: "./drizzle/migrations",
  // For local development with wrangler, we rely on wrangler d1 migrations apply
  // For direct introspection, set: driver: "d1-http" with accountId/databaseId/token
});
