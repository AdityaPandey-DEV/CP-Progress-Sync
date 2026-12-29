// Spaced repetition scheduler (a simplified SM-2, the algorithm behind Anki).
// Plain JS so `node --test` can test it without a build step.
//
// A card remembers: how many good reviews in a row (reps), the gap until the next review
// in days (interval), how easy the problem is for me (ease), and the next review date (due).

export const RATINGS = ['again', 'hard', 'good', 'easy'];
export const MASTERED_DAYS = 21;
const MIN_EASE = 1.3;

export const today = (d = new Date()) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};

export const addDays = (day, n) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const newCard = () => ({ reps: 0, interval: 0, ease: 2.5, lapses: 0, due: null, last: null });

/** Returns the card after rating it on `day`. Pure: does not change the input. */
export function schedule(card, rating, day = today()) {
  const c = { ...newCard(), ...card };
  let { reps, interval, ease, lapses } = c;

  if (rating === 'again') {
    reps = 0;
    lapses += 1;
    interval = 1;
    ease = Math.max(MIN_EASE, ease - 0.2);
  } else if (rating === 'hard') {
    interval = reps === 0 ? 1 : Math.max(interval + 1, Math.round(interval * 1.2));
    ease = Math.max(MIN_EASE, ease - 0.15);
    reps += 1;
  } else if (rating === 'good') {
    interval = reps === 0 ? 1 : reps === 1 ? 3 : Math.max(interval + 1, Math.round(interval * ease));
    reps += 1;
  } else if (rating === 'easy') {
    interval = reps === 0 ? 4 : Math.max(interval + 2, Math.round(interval * ease * 1.3));
    ease += 0.15;
    reps += 1;
  } else {
    throw new Error(`unknown rating: ${rating}`);
  }

  interval = Math.min(interval, 365);
  return { reps, interval, ease: Math.round(ease * 100) / 100, lapses, due: addDays(day, interval), last: day };
}

/** "1 day", "3 days", "2 weeks", "4 months": the label shown on each rating button. */
export function intervalLabel(days) {
  if (days < 14) return days === 1 ? '1 day' : `${days} days`;
  if (days < 60) return `${Math.round(days / 7)} weeks`;
  return `${Math.round(days / 30)} months`;
}

export const isDue = (card, day = today()) => !!card?.due && card.due <= day;
export const isMastered = (card) => (card?.interval ?? 0) >= MASTERED_DAYS;

/** Deterministic shuffle so the "new today" list does not change on every reload. */
export function seededShuffle(items, seed) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rand = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 2 ** 32;
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Today's queue: everything due (oldest first), then new problems up to the daily limit.
 * Problems with saved code come first among new ones, because they can be fully revised.
 */
export function buildQueue(problems, progress, { newPerDay, newDoneToday }, day = today()) {
  const due = problems
    .filter((p) => isDue(progress[p.id], day))
    .sort((a, b) => progress[a.id].due.localeCompare(progress[b.id].due));
  const fresh = seededShuffle(
    problems.filter((p) => !progress[p.id]),
    day,
  ).sort((a, b) => Number(b.hasCode) - Number(a.hasCode));
  const room = Math.max(0, newPerDay - newDoneToday);
  return { due, fresh: fresh.slice(0, room), newLeft: fresh.length };
}
