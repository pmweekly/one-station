"use client";
import { useState, useRef, useEffect } from "react";
import { Maximize2, Minimize2, ArrowUpDown } from "lucide-react";
import Image from "next/image";

interface Props {
  gameUrl: string;
  title: string;
  gameType: "URL" | "FILE";
  entryFile?: string | null;
  r2BaseUrl?: string;
  slug?: string;
  rating?: number;
  screenshots?: string[];
}

export default function GamePlayer({
  gameUrl,
  title,
  gameType,
  entryFile,
  r2BaseUrl,
  slug,
  rating,
  screenshots = [],
}: Props) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeShot, setActiveShot] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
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
      // iOS Safari doesn't support requestFullscreen
    }
  };

  const iframeSrc =
    gameType === "FILE"
      ? `${r2BaseUrl}/games/${slug}/${entryFile ?? "index.html"}`
      : gameUrl;

  return (
    <div className="max-w-4xl mx-auto">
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
          {isFullscreen && (
            <button
              onClick={toggleFullscreen}
              onMouseDown={(e) => e.preventDefault()}
              className="absolute top-3 right-3 p-2 bg-black/60 hover:bg-black/80 text-white rounded-full transition-colors cursor-pointer"
              aria-label="Exit fullscreen"
            >
              <Minimize2 size={16} />
            </button>
          )}
        </div>

        {/* Bottom bar */}
        <div className="bg-black px-4 h-12 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-white font-semibold text-sm truncate">{title}</span>
            {rating !== undefined && rating > 0 && (
              <span className="text-yellow-400 text-xs flex-shrink-0">★ {rating.toFixed(1)}</span>
            )}
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              onClick={() => setIsExpanded((v) => !v)}
              onMouseDown={(e) => e.preventDefault()}
              className="p-2 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label={isExpanded ? "Collapse" : "Expand"}
              title={isExpanded ? "Collapse" : "Expand"}
            >
              <ArrowUpDown size={15} />
            </button>
            <button
              onClick={toggleFullscreen}
              onMouseDown={(e) => e.preventDefault()}
              className="p-2 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Toggle fullscreen"
              title="Fullscreen"
            >
              <Maximize2 size={15} />
            </button>
          </div>
        </div>

        {/* Screenshots strip */}
        {screenshots.length > 0 && (
          <div className="bg-black border-t border-white/10 px-3 py-2">
            <div className="flex gap-2 overflow-x-auto">
              {screenshots.map((src, i) => (
                <button
                  key={i}
                  onClick={() => setActiveShot(src === activeShot ? null : src)}
                  className={`flex-shrink-0 rounded overflow-hidden border-2 transition-colors cursor-pointer ${
                    activeShot === src ? "border-purple-500" : "border-transparent hover:border-white/30"
                  }`}
                >
                  <Image
                    src={src}
                    alt={`${title} screenshot ${i + 1}`}
                    width={120}
                    height={68}
                    className="object-cover block"
                    style={{ width: 120, height: 68 }}
                    unoptimized
                  />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox */}
      {activeShot && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 cursor-pointer"
          onClick={() => setActiveShot(null)}
        >
          <Image
            src={activeShot}
            alt="Screenshot preview"
            width={1280}
            height={720}
            className="max-w-full max-h-full rounded-lg object-contain"
            unoptimized
          />
        </div>
      )}
    </div>
  );
}

