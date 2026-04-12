import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq, and } from "drizzle-orm";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { createDb } from "@/db";
import { articles } from "@/db/schema";

export const revalidate = 300;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { env } = await getCloudflareContext({ async: true });
  const db = createDb(env.DB);
  const article = await db.query.articles.findFirst({
    where: and(eq(articles.slug, slug), eq(articles.status, "PUBLISHED")),
    columns: { title: true, summary: true, metaTitle: true, metaDesc: true, coverImage: true },
  });
  if (!article) return { title: "Article Not Found" };
  return {
    title: article.metaTitle ?? article.title,
    description: article.metaDesc ?? article.summary ?? undefined,
    openGraph: {
      title: article.title,
      images: article.coverImage ? [{ url: article.coverImage }] : [],
    },
  };
}

export default async function ArticleDetailPage({ params }: Props) {
  const { slug } = await params;
  const { env } = await getCloudflareContext({ async: true });
  const db = createDb(env.DB);

  const article = await db.query.articles.findFirst({
    where: and(eq(articles.slug, slug), eq(articles.status, "PUBLISHED")),
  });
  if (!article) notFound();

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <nav className="text-xs text-black/40 mb-6 flex gap-1.5">
        <Link href="/" className="hover:text-black">Home</Link>
        <span>/</span>
        <Link href="/articles" className="hover:text-black">Articles</Link>
        <span>/</span>
        <span className="text-black/70 truncate">{article.title}</span>
      </nav>

      {article.coverImage && (
        <div className="relative w-full aspect-[16/9] rounded-lg overflow-hidden mb-8 bg-black/5">
          <Image
            src={article.coverImage}
            alt={article.title}
            fill
            priority
            className="object-cover"
          />
        </div>
      )}

      <h1 className="text-3xl font-semibold tracking-tight leading-tight">{article.title}</h1>

      {article.publishedAt && (
        <p className="mt-2 text-sm text-black/40">
          {new Date(article.publishedAt).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      )}

      {article.summary && (
        <p className="mt-4 text-lg text-black/60 leading-relaxed">{article.summary}</p>
      )}

      {article.content && (
        <div
          className="mt-8 prose prose-sm max-w-none"
          dangerouslySetInnerHTML={{ __html: article.content }}
        />
      )}
    </div>
  );
}
