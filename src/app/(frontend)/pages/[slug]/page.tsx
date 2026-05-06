import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { createDb } from "@/db";
import { pages } from "@/db/schema";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const db = createDb(env.DB);
    const { slug } = await params;
    const page = await db.select().from(pages).where(eq(pages.slug, slug)).get();
    if (!page) return {};
    return {
      title: page.metaTitle ?? page.title,
      description: page.metaDesc ?? undefined,
    };
  } catch {
    return {};
  }
}

export default async function StaticPage({ params }: Props) {
  const { env } = await getCloudflareContext({ async: true });
  const db = createDb(env.DB);
  const { slug } = await params;

  const page = await db.select().from(pages).where(eq(pages.slug, slug)).get();
  if (!page || !page.isPublished) notFound();

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <article
        className="static-page-content"
        dangerouslySetInnerHTML={{ __html: page.content }}
      />
    </div>
  );
}
