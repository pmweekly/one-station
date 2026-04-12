"use client";
import { useState } from "react";
import { Maximize2, Play } from "lucide-react";

interface Props {
  gameUrl: string;
  title: string;
  gameType: "URL" | "FILE";
  entryFile?: string | null;
  r2BaseUrl?: string;
  slug?: string;
}

export default function GamePlayer({ gameUrl, title, gameType, entryFile, r2BaseUrl, slug }: Props) {
  const [started, setStarted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const iframeSrc =
    gameType === "FILE"
      ? `${r2BaseUrl}/games/${slug}/${entryFile ?? "index.html"}`
      : gameUrl;

  const handleStart = () => {
    // Increment play count
    fetch(`/api/games/${slug}/play`, { method: "POST" }).catch(() => {});
    setStarted(true);
  };

  return (
    <div
      className={`relative bg-black overflow-hidden rounded-lg ${
        fullscreen
          ? "fixed inset-0 z-50 rounded-none"
          : "aspect-video w-full"
      }`}
    >
      {started ? (
        <>
          <iframe
            src={iframeSrc}
            title={title}
            className="w-full h-full border-0"
            allow="fullscreen; autoplay; gamepad"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock"
          />
          <button
            onClick={() => setFullscreen((v) => !v)}
            className="absolute top-2 right-2 p-2 bg-black/60 hover:bg-black/80 text-white rounded-full transition-colors"
            aria-label="Toggle fullscreen"
          >
            <Maximize2 size={16} />
          </button>
        </>
      ) : (
        <button
          onClick={handleStart}
          className="w-full h-full flex flex-col items-center justify-center gap-4 text-white"
          aria-label={`Play ${title}`}
        >
          <div className="w-20 h-20 rounded-full bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-center">
            <Play size={36} fill="white" className="ml-1" />
          </div>
          <span className="text-sm font-medium opacity-70">Click to Play</span>
        </button>
      )}
    </div>
  );
}
