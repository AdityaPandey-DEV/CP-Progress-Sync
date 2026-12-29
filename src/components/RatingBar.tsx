'use client';
import { schedule, intervalLabel, RATINGS } from '@/lib/srs.js';
import type { Card, Rating } from '@/lib/types';

const LABEL: Record<Rating, { text: string; help: string }> = {
  again: { text: 'Forgot', help: 'I could not solve it' },
  hard: { text: 'Hard', help: 'Got it, but slowly or with hints' },
  good: { text: 'Good', help: 'Got the approach after some thought' },
  easy: { text: 'Easy', help: 'Knew it immediately' },
};

/** The four answer buttons. Each one shows when the problem will come back. */
export function RatingBar({ card, onRate }: { card: Card | undefined; onRate: (r: Rating) => void }) {
  return (
    <div className="ratebar" role="group" aria-label="How well did you remember it?">
      {(RATINGS as Rating[]).map((r, i) => {
        const next = schedule(card ?? null, r).interval;
        return (
          <button key={r} className={`rate rate-${r}`} onClick={() => onRate(r)} title={LABEL[r].help}>
            <span className="rate-name">{LABEL[r].text}</span>
            <span className="rate-when">{r === 'again' ? 'again today' : intervalLabel(next)}</span>
            <kbd>{i + 1}</kbd>
          </button>
        );
      })}
    </div>
  );
}
