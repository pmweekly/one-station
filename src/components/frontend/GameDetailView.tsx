import Link from "next/link";
import type { Game } from "@/db/schema";
import GamePlayer from "./GamePlayer";
import GameCard from "./GameCard";
import CommentsSection from "./CommentsSection";
import { GameFeedbackButton } from "./GameFeedback";
import type { GameCardData } from "./GameCard";
import { RatingStats } from "./RatingStats";

interface Category {
  id: number;
  name: string;
  slug: string;
}

interface Collection {
  id: number;
  name: string;
  slug: string;
}

interface Props {
  game: Game;
  gameCats: Category[];
  gameColls: Collection[];
  relatedGames: GameCardData[];
  r2BaseUrl: string;
  showBreadcrumb?: boolean;
}

export default function GameDetailView({
  game,
  gameCats,
  gameColls,
  relatedGames,
  r2BaseUrl,
  showBreadcrumb = true,
}: Props) {
  return (
    <div className="max-w-[1440px] mx-auto px-4 py-5">
      {showBreadcrumb && (
        <nav className="text-xs mb-3 flex flex-wrap gap-1.5 items-center" style={{ color: 'var(--frontend-text-soft)' }}>
          <Link href="/" className="transition-colors" style={{ color: 'var(--frontend-text-soft)' }}>Home</Link>
          <span className="opacity-50">/</span>
          {gameCats[0] && (
            <>
              <Link href={`/category/${gameCats[0].slug}`} className="transition-colors" style={{ color: 'var(--frontend-text-soft)' }}>
                {gameCats[0].name}
              </Link>
              <span className="opacity-50">/</span>
            </>
          )}
          <span className="truncate max-w-[200px]" style={{ color: 'var(--frontend-text-muted)' }}>{game.title}</span>
        </nav>
      )}

      {/* Game player — centered, max-width controlled inside GamePlayer */}
      <GamePlayer
        gameUrl={game.gameUrl}
        title={game.title}
        gameType={game.gameType}
        entryFile={game.entryFile}
        r2BaseUrl={r2BaseUrl}
        slug={game.slug}
        rating={game.rating}
        screenshots={(() => { try { const v = JSON.parse(game.screenshots ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } })()}
      />

      {/* Mobile: horizontal scroll strip of related games */}
      {relatedGames.length > 0 && (
        <div className="flex lg:hidden gap-2 overflow-x-auto pb-1 mt-4 -mx-1 px-1">
          {relatedGames.map((g) => (
            <div key={g.id} className="w-[96px] flex-shrink-0">
              <GameCard game={g} />
            </div>
          ))}
        </div>
      )}

      {/* Title + meta */}
      <div className="mt-4 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--frontend-title)' }}>{game.title}</h1>
        <div className="flex flex-wrap items-center gap-2 mt-1.5 text-sm" style={{ color: 'var(--frontend-text-soft)' }}>
          <span>{(game.playCount ?? 0).toLocaleString()} plays</span>
          {game.rating > 0 && (
            <span className="neon-badge">★ {game.rating.toFixed(1)}</span>
          )}
          {gameCats.map((cat) => (
            <Link
              key={cat.id}
              href={`/category/${cat.slug}`}
              className="px-2.5 py-0.5 rounded-full text-xs font-medium transition-all"
              style={{
                border: '1px solid var(--frontend-accent-border)',
                color: 'var(--frontend-accent-strong)',
                backgroundColor: 'var(--frontend-accent-subtle)',
              }}
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </div>

      {/* ── Below-game two-column layout ── */}
      {/* Wide: [description (left, flex-1)] [ratings+comments (right, ~400px)] */}
      {/* Narrow: description → ratings → comments stacked */}
      <div className="mt-6 max-w-6xl mx-auto grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">

        {/* LEFT: game description */}
        {game.description && (
          <section className="game-split-panel p-6 min-w-0">
            <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--frontend-title)' }}>
              About {game.title}
            </h2>
            <div
              className="game-description leading-relaxed text-sm"
              style={{ color: 'var(--frontend-text-muted)' }}
              dangerouslySetInnerHTML={{ __html: game.description }}
            />
          </section>
        )}

        {/* RIGHT: ratings + comments */}
        <aside className="game-sidebar-panel p-4 xl:p-5 w-full space-y-5">
          <RatingStats
            gameSlug={game.slug}
            initialRating={game.rating}
            initialRatingCount={game.ratingCount}
          />
          <div className="pt-4 border-t" style={{ borderColor: 'var(--frontend-divider)' }}>
            <CommentsSection gameId={game.id} />
          </div>
        </aside>
      </div>

      {/* Desktop sidebar: related games */}
      {relatedGames.length > 0 && (
        <div className="mt-8 max-w-4xl mx-auto">
          <h2 className="section-header mb-3">More Games</h2>
          <div className="hidden lg:grid grid-cols-4 xl:grid-cols-6 gap-3">
            {relatedGames.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
