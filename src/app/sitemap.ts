import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { MetadataRoute } from "next";
import { createDb } from "@/db";
import { games, categories, articles } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { env } = await getCloudflareContext({ async: true });
  const db = createDb(env.DB);

  const siteUrl = env.NEXT_PUBLIC_SITE_URL ?? "https://example.com";

  const [publishedGames, allCategories, publishedArticles] = await Promise.all([
    db
      .select({ slug: games.slug, updatedAt: games.updatedAt })
      .from(games)
      .where(eq(games.status, "PUBLISHED")),
    db.select({ slug: categories.slug, updatedAt: categories.updatedAt }).from(categories),
    db
      .select({ slug: articles.slug, updatedAt: articles.updatedAt })
      .from(articles)
      .where(eq(articles.status, "PUBLISHED")),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/articles`, lastModified: new Date(), changeFrequency: "daily", priority: 0.7 },
  ];

  const gameRoutes: MetadataRoute.Sitemap = publishedGames.map((g) => ({
    url: `${siteUrl}/games/${g.slug}`,
    lastModified: g.updatedAt ? new Date(g.updatedAt) : new Date(),
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const categoryRoutes: MetadataRoute.Sitemap = allCategories.map((c) => ({
    url: `${siteUrl}/category/${c.slug}`,
    lastModified: c.updatedAt ? new Date(c.updatedAt) : new Date(),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const articleRoutes: MetadataRoute.Sitemap = publishedArticles.map((a) => ({
    url: `${siteUrl}/articles/${a.slug}`,
    lastModified: a.updatedAt ? new Date(a.updatedAt) : new Date(),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...gameRoutes, ...categoryRoutes, ...articleRoutes];
}
