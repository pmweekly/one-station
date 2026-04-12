// Cloudflare Workers / Pages bindings type declaration
// Augments the global CloudflareEnv interface used by @opennextjs/cloudflare

declare global {
  interface CloudflareEnv {
    // Cloudflare D1 Database
    DB: D1Database;

    // Cloudflare R2 Object Storage (native binding)
    R2_MEDIA: R2Bucket;

    // Cloudflare KV (ISR cache tags)
    CACHE: KVNamespace;

    // Environment variables
    NEXT_PUBLIC_SITE_URL: string;
    R2_PUBLIC_BASE_URL: string;

    // R2 S3-compatible API credentials (set as secrets)
    R2_ACCESS_KEY_ID: string;
    R2_SECRET_ACCESS_KEY: string;
    R2_ACCOUNT_ID: string;
    R2_BUCKET_NAME: string;
  }
}

export {};
