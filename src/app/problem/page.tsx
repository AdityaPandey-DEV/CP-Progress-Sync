'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ProblemView } from '@/components/ProblemView';
import { useProblem } from '@/lib/data';
import { forget, useSave } from '@/lib/store';
import { isDue, intervalLabel } from '@/lib/srs.js';

export default function ProblemPage() {
  return (
    <Suspense fallback={<p className="muted pad">Loading…</p>}>
      <Detail />
    </Suspense>
  );
}

function Detail() {
  const id = useSearchParams().get('id');
  const { data: p, error } = useProblem(id);
  const save = useSave();
  const card = id ? save?.progress[id] : undefined;

  if (!id) return <p className="error">No problem selected. <Link href="/problems/">Go to the list</Link></p>;
  if (error) return <p className="error" role="alert">{error} <Link href="/problems/">Back to problems</Link></p>;
  if (!p) return <p className="muted pad">Loading…</p>;

  return (
    <div className="detail">
      <nav className="small crumbs" aria-label="Breadcrumb">
        <Link href="/problems/">Problems</Link> / <span aria-current="page">{p.title}</span>
      </nav>

      <div className="schedule">
        <p className="small">
          {!card ? 'Not in your reviews yet.' : isDue(card) ? 'Due for review today.' : <>Next review on <strong>{card.due}</strong> (every {intervalLabel(card.interval)}).</>}
          {card && card.lapses > 0 && <span className="muted"> Forgotten {card.lapses}×.</span>}
        </p>
        <div className="row">
          <Link className="btn btn-small" href={`/review/?id=${encodeURIComponent(p.id)}`}>Review it now</Link>
          {card && (
            <button className="btn btn-ghost btn-small" onClick={() => confirm(`Reset your progress on “${p.title}”? It will count as not started.`) && forget(p.id)}>
              Reset progress
            </button>
          )}
        </div>
      </div>

      <ProblemView problem={p} mode="browse" revealed onReveal={() => {}} />
    </div>
  );
}
