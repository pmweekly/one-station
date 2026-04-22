"use client";

export function GameFeedbackButton({ slug }: { slug: string }) {
  return (
    <details className="text-sm group">
      <summary className="cursor-pointer text-black/40 hover:text-black list-none flex items-center gap-1.5">
        <span className="text-xs">⚑</span> Report an issue
      </summary>
      <GameFeedbackForm slug={slug} />
    </details>
  );
}

function GameFeedbackForm({ slug }: { slug: string }) {
  return (
    <form
      className="mt-3 border border-black/10 rounded-lg p-4 space-y-3"
      action="/api/feedback"
      method="POST"
    >
      <input type="hidden" name="gameSlug" value={slug} />
      <select
        name="type"
        className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm"
      >
        <option value="BROKEN">Game is broken</option>
        <option value="SLOW">Game is too slow</option>
        <option value="WRONG_COVER">Wrong cover image</option>
        <option value="OTHER">Other</option>
      </select>
      <textarea
        name="content"
        rows={2}
        placeholder="Optional details…"
        className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm resize-none"
      />
      <button type="submit" className="btn-pill btn-black text-sm px-4 py-1.5">
        Submit
      </button>
    </form>
  );
}
