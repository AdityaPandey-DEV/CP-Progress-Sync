'use client';
import Link from 'next/link';
import { useMemo } from 'react';
import { useIndex } from '@/lib/data';
import { streak, useSave } from '@/lib/store';
import { buildQueue, isMastered, today } from '@/lib/srs.js';

export default function Today() {
  const { data, error } = useIndex();
  const save = useSave();

  const s = useMemo(() => {
    if (!data || !save) return null;
    const day = today();
    const done = save.log[day] ?? { reviewed: 0, new: 0 };
    const q = buildQueue(data.problems, save.progress, { newPerDay: save.settings.newPerDay, newDoneToday: done.new }, day);
    const cards = Object.values(save.progress);
    return {
      due: q.due.length,
      fresh: q.fresh.length,
      newLeft: q.newLeft,
      doneToday: done.reviewed,
      started: cards.length,
      mastered: cards.filter(isMastered).length,
      total: data.problems.length,
      streak: streak(save.log),
    };
  }, [data, save]);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!s) return <p className="muted pad">Loading…</p>;

  const todo = s.due + s.fresh;
  const firstVisit = s.started === 0;

  return (
    <div className="today">
      <section className="hero-card">
        <p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        {todo > 0 ? (
          <>
            <h1>{todo} {todo === 1 ? 'problem' : 'problems'} to revise</h1>
            <p className="muted">
              {s.due > 0 && <>{s.due} due for review</>}
              {s.due > 0 && s.fresh > 0 && ' · '}
              {s.fresh > 0 && <>{s.fresh} new</>}
              {s.doneToday > 0 && <> · {s.doneToday} done today</>}
            </p>
            <Link href="/review/" className="btn btn-big">{s.doneToday > 0 ? 'Continue' : 'Start'}</Link>
          </>
        ) : (
          <>
            <h1>All done for today</h1>
            <p className="muted">
              You revised {s.doneToday} {s.doneToday === 1 ? 'problem' : 'problems'}. The next ones are scheduled for the coming days.
            </p>
            <Link href="/problems/" className="btn btn-ghost">Browse problems</Link>
          </>
        )}
      </section>

      {firstVisit && (
        <section className="block how">
          <h2>How this works</h2>
          <ol>
            <li>Read the problem and try to recall the approach before you look. Use hints if you are stuck.</li>
            <li>Show the answer: the key idea, the steps and your own code.</li>
            <li>Rate how well you remembered it. Problems you forget come back tomorrow; ones you know come back in days, then weeks.</li>
          </ol>
          <p className="small muted">Your progress is saved on this device. Back it up from Settings.</p>
        </section>
      )}

      <section aria-label="Progress" className="stat-grid">
        <div><strong>{s.streak}</strong><span>day streak</span></div>
        <div><strong>{s.started}</strong><span>of {s.total} started</span></div>
        <div><strong>{s.mastered}</strong><span>remembered for 3+ weeks</span></div>
        <div><strong>{s.newLeft}</strong><span>not started yet</span></div>
      </section>
      <div className="progress" role="img" aria-label={`${s.mastered} mastered, ${s.started - s.mastered} learning, ${s.total - s.started} not started`}>
        <span className="p-mastered" style={{ flex: s.mastered }} />
        <span className="p-learning" style={{ flex: s.started - s.mastered }} />
        <span className="p-new" style={{ flex: s.total - s.started }} />
      </div>
    </div>
  );
}
