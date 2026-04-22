import Link from "next/link";
import type { Game } from "@/db/schema";
import GamePlayer from "./GamePlayer";
import GameCard from "./GameCard";
import CommentsSection from "./CommentsSection";
import { GameFeedbackButton } from "./GameFeedback";
import type { GameCardData } from "./GameCard";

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
        <nav className="text-xs text-black/40 mb-3 flex flex-wrap gap-1.5 items-center">
          <Link href="/" className="hover:text-black">Home</Link>
          <span>/</span>
          {gameCats[0] && (
            <>
              <Link href={`/category/${gameCats[0].slug}`} className="hover:text-black">
                {gameCats[0].name}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-black/70 truncate max-w-[200px]">{game.title}</span>
        </nav>
      )}

      {/* Main layout: game takes flex-1, sidebar fixed on right */}
      <div className="flex flex-col lg:flex-row gap-3 items-start">

        {/* Left: game player + info */}
        <div className="flex-1 min-w-0 space-y-4">
          <GamePlayer
            gameUrl={game.gameUrl}
            title={game.title}
            gameType={game.gameType}
            entryFile={game.entryFile}
            r2BaseUrl={r2BaseUrl}
            slug={game.slug}
            rating={game.rating}
          />

          {/* Mobile: horizontal scroll strip of related games */}
          {relatedGames.length > 0 && (
            <div className="flex lg:hidden gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {relatedGames.map((g) => (
                <div key={g.id} className="w-[96px] flex-shrink-0">
                  <GameCard game={g} />
                </div>
              ))}
            </div>
          )}

          {/* Title + meta */}
          <div>
            <h1 className="text-xl font-semibold tracking-tight">{game.title}</h1>
            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-sm text-black/50">
              <span>{(game.playCount ?? 0).toLocaleString()} plays</span>
              {game.rating > 0 && <span>&#9733; {game.rating.toFixed(1)}</span>}
              {gameCats.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  className="px-2.5 py-0.5 rounded-full border border-black/15 hover:bg-black hover:text-white hover:border-black transition-colors text-xs"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Description */}
          {game.description && (
            <div className="max-w-2xl">
              <h2 className="text-base font-semibold mb-2">About {game.title}</h2>
              <div
                className="prose prose-sm max-w-none text-black/70"
                dangerouslySetInnerHTML={{ __html: game.description }}
              />
            </div>
          )}

          {/* Collections */}
          {gameColls.length > 0 && (
            <div>
              <h2 className="text-xs mono-label text-black/40 mb-2">Collections</h2>
              <div className="flex flex-wrap gap-2">
                {gameColls.map((col) => (
                  <Link
                    key={col.id}
                    href={`/collection/${col.slug}`}
                    className="px-3 py-1 rounded-full border border-black/15 text-sm hover:bg-black hover:text-white transition-colors"
                  >
                    {col.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <GameFeedbackButton slug={game.slug} />

          <CommentsSection gameId={game.id} gameSlug={game.slug} />
        </div>

        {/* Right sidebar: related games (desktop only) */}
        {relatedGames.length > 0 && (
          <aside className="hidden lg:block w-52 xl:w-60 flex-shrink-0">
            <h2 className="text-xs mono-label text-black/40 mb-2">More Games</h2>
            <div className="grid grid-cols-2 gap-2">
              {relatedGames.map((g) => (
                <GameCard key={g.id} game={g} />
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
