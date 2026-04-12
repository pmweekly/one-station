import Link from "next/link";
import Image from "next/image";
import { Play } from "lucide-react";

export interface GameCardData {
  id: number;
  title: string;
  slug: string;
  coverImage: string;
  playCount: number;
  rating: number;
  tags?: string | null; // JSON string
  categories?: { name: string; slug: string }[];
}

interface Props {
  game: GameCardData;
  /** Lazy-load image; set false only for above-the-fold LCP cards */
  lazy?: boolean;
}

export default function GameCard({ game, lazy = true }: Props) {
  const tags: string[] = (() => {
    try {
      return JSON.parse(game.tags ?? "[]");
    } catch {
      return [];
    }
  })();

  return (
    <Link
      href={`/games/${game.slug}`}
      className="group block rounded-lg overflow-hidden border border-transparent hover:border-black/10 transition-colors"
    >
      {/* Cover */}
      <div className="relative aspect-[4/3] bg-black/5 overflow-hidden rounded-lg">
        {game.coverImage ? (
          <Image
            src={game.coverImage}
            alt={game.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            loading={lazy ? "lazy" : "eager"}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Play size={32} className="text-black/20" />
          </div>
        )}

        {/* Play overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/30 transition-colors">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-white rounded-full p-3">
            <Play size={20} fill="black" className="text-black" />
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="pt-2 pb-1 px-0.5">
        <h3 className="text-sm font-medium tracking-tight truncate leading-snug">
          {game.title}
        </h3>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-black/40">
            {(game.playCount ?? 0).toLocaleString()} plays
          </span>
          {game.rating > 0 && (
            <>
              <span className="text-black/20">·</span>
              <span className="text-xs text-black/40">
                ★ {game.rating.toFixed(1)}
              </span>
            </>
          )}
        </div>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="mono-label text-[10px] px-2 py-0.5 bg-black/5 rounded-full text-black/50"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
