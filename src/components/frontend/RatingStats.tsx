'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';

interface Props {
  gameSlug: string;
  initialRating: number;
  initialRatingCount: number;
}

export function RatingStats({ gameSlug, initialRating, initialRatingCount }: Props) {
  const storageKey = `rated_game_${gameSlug}`;
  const [rating, setRating] = useState(initialRating);
  const [ratingCount, setRatingCount] = useState(initialRatingCount);
  const [hovered, setHovered] = useState(0);
  const [userRating, setUserRating] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    return Number(localStorage.getItem(storageKey) ?? 0);
  });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const handleRate = async (stars: number) => {
    if (userRating || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/games/${gameSlug}/rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stars }),
      });
      if (res.ok) {
        const json = await res.json() as { data: { rating: number; ratingCount: number } };
        setRating(json.data.rating);
        setRatingCount(json.data.ratingCount);
        setUserRating(stars);
        localStorage.setItem(storageKey, String(stars));
        setMessage(`You rated ${stars}/5!`);
      } else {
        setMessage('Failed to submit rating.');
      }
    } catch {
      setMessage('Network error.');
    } finally {
      setSubmitting(false);
    }
  };

  const display = hovered || userRating || Math.round(rating);

  return (
    <div
      className="rounded-xl p-5"
      style={{ backgroundColor: 'var(--frontend-panel-bg-alt)', border: '1px solid var(--frontend-divider)' }}
    >
      <h3 className="font-bold text-base mb-4" style={{ color: 'var(--frontend-title)' }}>Rate this game</h3>

      {/* Interactive stars */}
      <div className="flex items-center gap-1 mb-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            onClick={() => handleRate(i)}
            onMouseEnter={() => !userRating && setHovered(i)}
            onMouseLeave={() => setHovered(0)}
            disabled={!!userRating || submitting}
            className="transition-transform hover:scale-110 disabled:cursor-default cursor-pointer"
            aria-label={`Rate ${i} stars`}
          >
            <Star
              className="w-7 h-7"
              style={{
                fill: i <= display ? '#f59e0b' : 'transparent',
                color: i <= display ? '#f59e0b' : 'var(--frontend-text-soft)',
                transition: 'fill 0.1s, color 0.1s',
              }}
            />
          </button>
        ))}
        <span className="font-bold text-base ml-2" style={{ color: 'var(--frontend-text-primary)' }}>
          {rating > 0 ? rating.toFixed(1) : '—'}
        </span>
        <span className="text-sm ml-1" style={{ color: 'var(--frontend-text-soft)' }}>
          ({ratingCount})
        </span>
      </div>

      {message && (
        <p className="text-sm" style={{ color: userRating ? 'var(--frontend-accent-strong)' : 'var(--frontend-text-soft)' }}>
          {message}
        </p>
      )}
      {!userRating && !message && (
        <p className="text-xs" style={{ color: 'var(--frontend-text-soft)' }}>
          Click a star to rate
        </p>
      )}
    </div>
  );
}
