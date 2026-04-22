"use client";
import { useState, useRef, useEffect } from "react";
import { Maximize2, Minimize2, ArrowUpDown } from "lucide-react";

interface Props {
  gameUrl: string;
  title: string;
  gameType: "URL" | "FILE";
  entryFile?: string | null;
  r2BaseUrl?: string;
  slug?: string;
  rating?: number;
}

function StarRating({ rating }: { rating: number }) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  const empty = 5 - full - (half ? 1 : 0);
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: full }).map((_, i) => (
        <span key={`f${i}`} className="text-yellow-400 text-sm leading-none">★</span>
      ))}
      {half && <span className="text-yellow-400 text-sm leading-none opacity-60">★</span>}
      {Array.from({ length: empty }).map((_, i) => (
        <span key={`e${i}`} className="text-white/20 text-sm leading-none">★</span>
      ))}
      <span className="text-white/60 text-xs ml-1">{rating.toFixed(1)}</span>
    </span>
  );
}

export default function GamePlayer({ gameUrl, title, gameType, entryFile, r2BaseUrl, slug, rating }: Props) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Record play count on mount
    fetch(`/api/games/${slug}/play`, { method: "POST" }).catch(() => {});

    const onFSChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFSChange);
    return () => document.removeEventListener("fullscreenchange", onFSChange);
  }, [slug]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback: some browsers (e.g. iOS Safari) don't support requestFullscreen
    }
  };

  const iframeSrc =
    gameType === "FILE"
      ? `${r2BaseUrl}/games/${slug}/${entryFile ?? "index.html"}`
      : gameUrl;

  return (
    <div className="w-full rounded-lg overflow-hidden shadow-lg">
      {/* Game viewport */}
      <div
        ref={containerRef}
        className={`relative bg-black w-full transition-all duration-300 ${
          isExpanded ? "h-[calc(100svh-88px)]" : "aspect-video"
        }`}
      >
        <iframe
          src={iframeSrc}
          title={title}
          className="w-full h-full border-0"
          allow="fullscreen; autoplay; gamepad"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock"
        />
        {/* Fullscreen-only exit overlay */}
        {isFullscreen && (
          <button
            onClick={toggleFullscreen}
            onMouseDown={(e) => e.preventDefault()}
            className="absolute top-3 right-3 p-2 bg-black/60 hover:bg-black/80 text-white rounded-full transition-colors"
            aria-label="Exit fullscreen"
          >
            <Minimize2 size={16} />
          </button>
        )}
      </div>

      {/* Bottom info bar */}
      <div className="bg-[#0d1117] px-4 h-11 flex items-center justify-between gap-3">
        {/* Title */}
        <span className="text-white font-bold text-sm truncate">{title}</span>

        {/* Right: rating + action buttons */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {rating !== undefined && rating > 0 && <StarRating rating={rating} />}

          {/* Expand/Collapse (theatre mode) */}
          <button
            onClick={() => setIsExpanded((v) => !v)}
            onMouseDown={(e) => e.preventDefault()}
            className="bg-cyan-400 hover:bg-cyan-300 text-black rounded-full p-1.5 transition-colors"
            aria-label={isExpanded ? "Collapse game" : "Expand game"}
            title={isExpanded ? "Collapse" : "Expand"}
          >
            <ArrowUpDown size={15} />
          </button>

          {/* Fullscreen */}
          <button
            onClick={toggleFullscreen}
            onMouseDown={(e) => e.preventDefault()}
            className="bg-cyan-400 hover:bg-cyan-300 text-black rounded-full p-1.5 transition-colors"
            aria-label="Toggle fullscreen"
            title="Fullscreen"
          >
            <Maximize2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
