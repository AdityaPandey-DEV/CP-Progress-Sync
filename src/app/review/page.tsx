'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ProblemView } from '@/components/ProblemView';
import { RatingBar } from '@/components/RatingBar';
import { loadProblem, useIndex, useProblem } from '@/lib/data';
import { rate, useSave } from '@/lib/store';
import { buildQueue, intervalLabel, today } from '@/lib/srs.js';
import type { Rating } from '@/lib/types';

export default function ReviewPage() {
  return (
    <Suspense fallback={<p className="muted pad">Loading…</p>}>
      <Review />
    </Suspense>
  );
}

function Review() {
  const only = useSearchParams().get('id');
  const { data, error } = useIndex();
  const save = useSave();
  const [queue, setQueue] = useState<string[] | null>(null);
  const [pos, setPos] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [last, setLast] = useState<{ title: string; when: string } | null>(null);
  const total = useRef(0);

  // Build the session once. Rating changes progress, but the session list stays fixed.
  useEffect(() => {
    if (!data || !save || queue) return;
    if (only) {
      setQueue([only]);
      total.current = 1;
      return;
    }
    const day = today();
    const q = buildQueue(data.problems, save.progress, { newPerDay: save.settings.newPerDay, newDoneToday: save.log[day]?.new ?? 0 }, day);
    const ids = [...q.due, ...q.fresh].map((p) => p.id);
    setQueue(ids);
    total.current = ids.length;
  }, [data, save, queue, only]);

  const id = queue?.[pos] ?? null;
  const { data: problem, error: pErr } = useProblem(id);

  // Prefetch the next problem so the next card opens instantly.
  useEffect(() => {
    const next = queue?.[pos + 1];
    if (next) loadProblem(next).catch(() => {});
  }, [queue, pos]);

  const onRate = useCallback(
    (r: Rating) => {
      if (!id || !queue || !problem) return;
      const card = rate(id, r);
      setLast({ title: problem.title, when: r === 'again' ? 'later today' : `in ${intervalLabel(card.interval)}` });
      // Forgotten problems come back at the end of this session too.
      if (r === 'again' && !only) setQueue([...queue, id]);
      setPos((p) => p + 1);
      setRevealed(false);
      window.scrollTo({ top: 0 });
    },
    [id, queue, problem, only],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (!revealed && e.code === 'Space') {
        e.preventDefault();
        setRevealed(true);
      } else if (!revealed && e.key.toLowerCase() === 'h') {
        (document.querySelector('.recall .btn-ghost') as HTMLButtonElement | null)?.click();
      } else if (revealed && ['1', '2', '3', '4'].includes(e.key)) {
        onRate((['again', 'hard', 'good', 'easy'] as Rating[])[Number(e.key) - 1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [revealed, onRate]);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!queue || !save) return <p className="muted pad">Loading…</p>;

  if (pos >= queue.length) {
    return (
      <section className="hero-card done">
        <h1>{queue.length === 0 ? 'Nothing to revise right now' : 'Session complete'}</h1>
        {queue.length > 0 && <p className="muted">You revised {total.current} {total.current === 1 ? 'problem' : 'problems'}{queue.length > total.current ? `, and went back over ${queue.length - total.current} you forgot` : ''}.</p>}
        <div className="row">
          <Link href="/" className="btn">Back to today</Link>
          <Link href="/problems/" className="btn btn-ghost">Browse problems</Link>
        </div>
      </section>
    );
  }

  const left = queue.length - pos;
  return (
    <div className="review">
      <div className="session-bar">
        <Link href="/" className="small">← Stop</Link>
        <span className="small muted" aria-live="polite">{left} left</span>
        <div className="session-progress" aria-hidden><span style={{ width: `${(pos / queue.length) * 100}%` }} /></div>
      </div>
      {last && <p className="small muted last" aria-live="polite">“{last.title}” comes back {last.when}.</p>}

      {pErr && <p className="error" role="alert">{pErr}</p>}
      {!problem && !pErr && <p className="muted pad">Loading…</p>}
      {problem && <ProblemView problem={problem} mode="review" revealed={revealed} onReveal={() => setRevealed(true)} />}

      {problem && revealed && (
        <div className="ratebar-wrap">
          <p className="small muted">How well did you remember it?</p>
          <RatingBar card={save.progress[problem.id]} onRate={onRate} />
        </div>
      )}
    </div>
  );
}
