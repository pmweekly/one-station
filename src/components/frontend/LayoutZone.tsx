import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import Link from "next/link";
import { createDb } from "@/db";
import { layoutZones, layoutBlocks } from "@/db/schema";

interface Props {
  zoneKey: string;
  className?: string;
}

type BlockType = "HTML" | "PARAGRAPH" | "HEADING" | "BANNER_AD" | "URL_LINK" | "GAME_LIST";

interface BlockContent {
  html?: string;
  text?: string;
  level?: number;
  imageUrl?: string;
  linkUrl?: string;
  altText?: string;
  url?: string;
  label?: string;
  categorySlug?: string;
  collectionSlug?: string;
  limit?: number;
}

function renderBlock(type: BlockType, rawContent: string) {
  let content: BlockContent = {};
  try {
    content = JSON.parse(rawContent ?? "{}");
  } catch {
    content = { html: rawContent };
  }

  switch (type) {
    case "HTML":
      return (
        <div
          className="prose prose-sm max-w-none"
          dangerouslySetInnerHTML={{ __html: content.html ?? "" }}
        />
      );
    case "PARAGRAPH":
      return <p className="text-sm text-black/70 leading-relaxed">{content.text}</p>;
    case "HEADING":
      return (
        <h2
          className={`font-semibold tracking-tight ${
            (content.level ?? 2) === 1 ? "text-2xl" : "text-lg"
          }`}
        >
          {content.text}
        </h2>
      );
    case "BANNER_AD":
      if (!content.imageUrl) return null;
      return content.linkUrl ? (
        <a href={content.linkUrl} target="_blank" rel="noopener noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={content.imageUrl}
            alt={content.altText ?? ""}
            className="w-full rounded-lg object-cover"
          />
        </a>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={content.imageUrl}
          alt={content.altText ?? ""}
          className="w-full rounded-lg object-cover"
        />
      );
    case "URL_LINK":
      return (
        <Link
          href={content.url ?? "#"}
          className="text-sm underline underline-offset-4 hover:opacity-60 transition-opacity"
        >
          {content.label ?? content.url}
        </Link>
      );
    case "GAME_LIST":
      // Rendered dynamically by the parent page injecting games — no-op here
      return null;
    default:
      return null;
  }
}

export default async function LayoutZone({ zoneKey, className }: Props) {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const db = createDb(env.DB);

    const zone = await db.query.layoutZones.findFirst({
      where: eq(layoutZones.zoneKey, zoneKey),
    });
    if (!zone) return null;

    const blocks = await db
      .select()
      .from(layoutBlocks)
      .where(eq(layoutBlocks.zoneId, zone.id))
      .orderBy(layoutBlocks.sortOrder);

    const enabledBlocks = blocks.filter((b) => b.isEnabled);
    if (enabledBlocks.length === 0) return null;

    return (
      <div className={className}>
        {enabledBlocks.map((block) => (
          <div key={block.id}>
            {renderBlock(block.type as BlockType, block.content ?? "")}
          </div>
        ))}
      </div>
    );
  } catch {
    return null;
  }
}
