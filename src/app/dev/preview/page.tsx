import GameDetailView from "@/components/frontend/GameDetailView";

export const revalidate = 0;

export default function Page() {
  const mockGame = {
    id: 1,
    title: "Jetski Race (Preview)",
    slug: "jetski-race-preview",
    playCount: 4123,
    rating: 4.1,
    gameUrl: "",
    gameType: "FILE",
    entryFile: "index.html",
    description: `
      <p>Have you ever experienced the speed and thrill of the waves? <strong>Jetski Race</strong> is a racing game that will give you that exciting experience when driving a jet ski at high speed on a river full of challenging obstacles.</p>
      <h3>How to play</h3>
      <p>Use the left/right arrow keys to steer. Reach the finish line while avoiding obstacles.</p>
    `,
  };

  const gameCats = [{ id: 1, name: "Racing Games", slug: "racing-games" }];
  const gameColls = [{ id: 1, name: "Top Picks", slug: "top-picks" }];
  const relatedGames: any[] = [];

  // r2BaseUrl left empty so FILE type iframe points to /games/{slug}/index.html
  return (
    <div className="p-6">
      <GameDetailView
        game={mockGame as any}
        gameCats={gameCats}
        gameColls={gameColls}
        relatedGames={relatedGames}
        r2BaseUrl=""
        showBreadcrumb={true}
      />
    </div>
  );
}
