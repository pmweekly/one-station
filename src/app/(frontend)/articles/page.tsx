import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, desc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { createDb } from "@/db";
import { articles } from "@/db/schema";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Articles",
  description: "Game news, guides, and updates",
};

export default async function ArticlesPage() {
  const { env } = await getCloudflareContext({ async: true });
  const db = createDb(env.DB);

  const rows = await db
    .select({
      id: articles.id,
      title: articles.title,
      slug: articles.slug,
      summary: articles.summary,
      coverImage: articles.coverImage,
      publishedAt: articles.publishedAt,
    })
    .from(articles)
    .where(eq(articles.status, "PUBLISHED"))
    .orderBy(desc(articles.publishedAt))
    .limit(30);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight mb-8">Articles</h1>

      {rows.length === 0 ? (
        <p className="text-sm text-black/40">No articles yet.</p>
      ) : (
        <ul className="space-y-8">
          {rows.map((article) => (
            <li key={article.id}>
              <Link
                href={`/articles/${article.slug}`}
                className="group flex gap-4 items-start"
              >
                {article.coverImage && (
                  <div className="relative w-28 h-20 rounded-lg overflow-hidden shrink-0 bg-black/5">
                    <Image
                      src={article.coverImage}
                      alt={article.title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                )}
                <div>
                  <h2 className="text-base font-medium tracking-tight group-hover:underline underline-offset-4">
                    {article.title}
                  </h2>
                  {article.summary && (
                    <p className="mt-1 text-sm text-black/50 line-clamp-2">{article.summary}</p>
                  )}
                  {article.publishedAt && (
                    <p className="mt-1.5 text-xs text-black/30">
                      {new Date(article.publishedAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
