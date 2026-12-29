'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useDeferredValue, useMemo } from 'react';
import { useIndex } from '@/lib/data';
import { useSave } from '@/lib/store';
import { isDue, isMastered, intervalLabel } from '@/lib/srs.js';
import type { Card, ProblemSummary } from '@/lib/types';

type Status = 'all' | 'new' | 'due' | 'learning' | 'mastered' | 'noted';
const STATUS: { v: Status; label: string }[] = [
  { v: 'all', label: 'All' },
  { v: 'due', label: 'Due' },
  { v: 'new', label: 'Not started' },
  { v: 'learning', label: 'Learning' },
  { v: 'mastered', label: 'Mastered' },
  { v: 'noted', label: 'With my notes' },
];

export default function ProblemsPage() {
  return (
    <Suspense fallback={<p className="muted pad">Loading…</p>}>
      <Problems />
    </Suspense>
  );
}

function Problems() {
  const { data, error } = useIndex();
  const save = useSave();
  const params = useSearchParams();
  const router = useRouter();

  // Filters live in the URL so the back button and shared links keep them.
  const q = params.get('q') ?? '';
  const diff = params.get('difficulty') ?? '';
  const platform = params.get('platform') ?? '';
  const tag = params.get('tag') ?? '';
  const status = (params.get('status') ?? 'all') as Status;
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v && v !== 'all') next.set(k, v);
    else next.delete(k);
    router.replace(`/problems/${next.size ? `?${next}` : ''}`, { scroll: false });
  };
  const query = useDeferredValue(q);

  const tags = useMemo(() => {
    const c = new Map<string, number>();
    data?.problems.forEach((p) => p.tags.forEach((t) => c.set(t, (c.get(t) ?? 0) + 1)));
    return [...c].sort((a, b) => b[1] - a[1]);
  }, [data]);

  const list = useMemo(() => {
    if (!data || !save) return [];
    const needle = query.trim().toLowerCase();
    const match = (p: ProblemSummary) => {
      const card = save.progress[p.id];
      if (needle && !p.title.toLowerCase().includes(needle) && String(p.number ?? '') !== needle) return false;
      if (diff && p.difficulty !== diff) return false;
      if (platform && p.platform !== platform) return false;
      if (tag && !p.tags.includes(tag)) return false;
      if (status === 'new' && card) return false;
      if (status === 'due' && !isDue(card)) return false;
      if (status === 'learning' && (!card || isMastered(card))) return false;
      if (status === 'mastered' && !isMastered(card)) return false;
      if (status === 'noted' && !save.notes[p.id]) return false;
      return true;
    };
    return data.problems.filter(match).sort((a, b) => (a.number ?? 1e9) - (b.number ?? 1e9) || a.title.localeCompare(b.title));
  }, [data, save, query, diff, platform, tag, status]);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!data || !save) return <p className="muted pad">Loading…</p>;
  const filtered = q || diff || platform || tag || status !== 'all';

  return (
    <div className="problems">
      <h1>Problems</h1>
      <div className="filters">
        <input
          type="search"
          placeholder="Search by name or number"
          aria-label="Search problems"
          defaultValue={q}
          onChange={(e) => set('q', e.target.value)}
        />
        <select aria-label="Difficulty" value={diff} onChange={(e) => set('difficulty', e.target.value)}>
          <option value="">Any difficulty</option>
          <option>Easy</option>
          <option>Medium</option>
          <option>Hard</option>
        </select>
        <select aria-label="Platform" value={platform} onChange={(e) => set('platform', e.target.value)}>
          <option value="">Any platform</option>
          <option>LeetCode</option>
          <option>Codeforces</option>
        </select>
        <select aria-label="Topic" value={tag} onChange={(e) => set('tag', e.target.value)}>
          <option value="">Any topic</option>
          {tags.map(([t, n]) => <option key={t} value={t}>{t} ({n})</option>)}
        </select>
      </div>
      <div className="chips" role="radiogroup" aria-label="Status">
        {STATUS.map((s) => (
          <button key={s.v} role="radio" aria-checked={status === s.v} onClick={() => set('status', s.v)}>{s.label}</button>
        ))}
      </div>
      <p className="small muted" aria-live="polite">
        {list.length} of {data.problems.length} problems
        {filtered && <> · <button className="linklike" onClick={() => router.replace('/problems/')}>Clear filters</button></>}
      </p>

      {list.length === 0 ? (
        <p className="muted pad">No problems match these filters.</p>
      ) : (
        <ul className="plist">
          {list.map((p) => <Row key={p.id} p={p} card={save.progress[p.id]} noted={!!save.notes[p.id]} />)}
        </ul>
      )}
    </div>
  );
}

function Row({ p, card, noted }: { p: ProblemSummary; card?: Card; noted: boolean }) {
  const state = !card ? 'Not started' : isDue(card) ? 'Due' : isMastered(card) ? 'Mastered' : `In ${intervalLabel(Math.max(1, daysUntil(card.due!)))}`;
  return (
    <li>
      <Link href={`/problem/?id=${encodeURIComponent(p.id)}`}>
        <span className="pnum">{p.number ?? (p.platform === 'Codeforces' ? 'CF' : '')}</span>
        <span className="ptitle">
          {p.title}
          <span className="small muted">{p.tags.slice(0, 3).join(' · ')}{noted ? ' · ✎ note' : ''}</span>
        </span>
        {p.difficulty && <span className={`diff diff-${p.difficulty.toLowerCase()}`}>{p.difficulty}</span>}
        <span className={`pstate ${!card ? 'is-new' : isDue(card) ? 'is-due' : ''}`}>{state}</span>
      </Link>
    </li>
  );
}

const daysUntil = (day: string) => Math.round((new Date(`${day}T00:00:00`).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);
