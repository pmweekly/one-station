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
  return (
    <Link href={`/games/${game.slug}`} className="game-card group">
      {/* ── 封面图区（4:3 比例）─────────────────────────────── */}
      <div className="relative aspect-[4/3] overflow-hidden">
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
          /* 无封面时的占位区 */
          <div
            className="w-full h-full flex items-center justify-center"
            style={{ backgroundColor: "var(--frontend-panel-bg)" }}
          >
            <Play size={32} style={{ color: "var(--frontend-accent-border)" }} />
          </div>
        )}

        {/* hover 时半透明遮罩，增强层次感 */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200" />

        {/* 评分徽章：右上角常驻显示 */}
        {game.rating > 0 && (
          <div className="absolute top-2 right-2">
            <span className="neon-badge">★ {game.rating.toFixed(1)}</span>
          </div>
        )}
      </div>

      {/* ── 信息区 ──────────────────────────────────────────── */}
      <div className="px-2.5 pt-2 pb-1.5">
        {/* 游戏标题 */}
        <h3
          className="text-sm font-semibold tracking-tight truncate leading-snug"
          style={{ color: "var(--frontend-text-primary)" }}
        >
          {game.title}
        </h3>
        {/* 播放次数 */}
        <p className="text-xs mt-0.5" style={{ color: "var(--frontend-text-soft)" }}>
          {(game.playCount ?? 0).toLocaleString()} plays
        </p>
      </div>

      {/* ── Play Now 按钮（常驻底部）───────────────────────── */}
      <div className="play-now-btn">
        <Play size={10} fill="currentColor" strokeWidth={0} />
        PLAY NOW
      </div>
    </Link>
  );
}
