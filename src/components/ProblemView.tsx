'use client';
// One problem, shown in recall order: statement → hints one by one → answer.
// In review mode the tags stay hidden until the answer, because a tag like "Sliding Window" gives the idea away.
import { useEffect, useState } from 'react';
import type { Problem } from '@/lib/types';
import { saveNote, useSave } from '@/lib/store';

type Props = { problem: Problem; mode: 'review' | 'browse'; revealed: boolean; onReveal: () => void };

export function Badges({ p, showTags }: { p: Pick<Problem, 'platform' | 'difficulty' | 'tags' | 'number' | 'contest'>; showTags: boolean }) {
  return (
    <ul className="badges" aria-label="Problem details">
      <li>{p.platform}{p.number ? ` #${p.number}` : ''}</li>
      {p.difficulty && <li className={`diff diff-${p.difficulty.toLowerCase()}`}>{p.difficulty}</li>}
      {p.contest && <li>{p.contest}</li>}
      {showTags && p.tags.map((t) => <li key={t} className="tag">{t}</li>)}
    </ul>
  );
}

export function ProblemView({ problem: p, mode, revealed, onReveal }: Props) {
  const ex = p.explanation;
  const hints = ex?.hints ?? [];
  const [shownHints, setShownHints] = useState(0);
  const [showStatement, setShowStatement] = useState(true);

  useEffect(() => {
    setShownHints(0);
    setShowStatement(true);
  }, [p.id]);

  const open = mode === 'browse' || revealed;

  return (
    <article className="problem">
      <header>
        <h1>{p.title}</h1>
        <Badges p={p} showTags={open} />
      </header>

      {p.statement ? (
        <section className="block">
          <button className="block-toggle" aria-expanded={showStatement} onClick={() => setShowStatement((v) => !v)}>
            Problem statement <span aria-hidden>{showStatement ? '−' : '+'}</span>
          </button>
          {showStatement && <div className="statement" dangerouslySetInnerHTML={{ __html: p.statement }} />}
        </section>
      ) : (
        <p className="muted small">
          The statement is not saved in the repo.{' '}
          {p.url && <a href={p.url} target="_blank" rel="noopener">Open it on {p.platform} ↗</a>}
        </p>
      )}

      {!open && (
        <section className="block recall">
          <p className="recall-prompt">How would you solve it? Say the approach and its complexity out loud before you check.</p>
          {hints.slice(0, shownHints).map((h, i) => (
            <p key={i} className="hint"><strong>Hint {i + 1}.</strong> {h}</p>
          ))}
          <div className="row recall-actions">
            {shownHints < hints.length && (
              <button className="btn btn-ghost" onClick={() => setShownHints((n) => n + 1)}>
                Show hint {shownHints + 1} of {hints.length} <kbd>H</kbd>
              </button>
            )}
            <button className="btn" onClick={onReveal}>Show answer <kbd>Space</kbd></button>
          </div>
        </section>
      )}

      {open && (
        <>
          <Explanation p={p} />
          <MyNote id={p.id} />
          <Solutions p={p} />
          <p className="small muted links">
            {p.url && <a href={p.url} target="_blank" rel="noopener">Open on {p.platform} ↗</a>}
            <a href={`https://github.com/AdityaPandey-DEV/CP-Progress-Sync/tree/main/${encodeURI(p.source)}`} target="_blank" rel="noopener">
              Source on GitHub ↗
            </a>
          </p>
        </>
      )}
    </article>
  );
}

function Explanation({ p }: { p: Problem }) {
  const ex = p.explanation;
  if (!ex) {
    return (
      <section className="block">
        <h2>Explanation</h2>
        <p className="muted">No explanation yet. Write the key idea in your own words below.</p>
      </section>
    );
  }
  return (
    <section className="block">
      <h2>
        Explanation{' '}
        {ex.status === 'draft' ? (
          <span className="pill pill-warn" title={`Written by ${ex.model ?? 'AI'} on ${ex.generatedAt ?? 'unknown date'}`}>AI draft, not checked yet</span>
        ) : (
          <span className="pill pill-ok">Checked by me</span>
        )}
      </h2>
      {ex.myWords && (
        <div className="mine">
          <h3>In my words</h3>
          <p className="prewrap">{ex.myWords}</p>
        </div>
      )}
      <h3>Key idea</h3>
      <p>{ex.keyIdea}</p>
      <h3>Approach</h3>
      <ol>{ex.approach.map((s, i) => <li key={i}>{s}</li>)}</ol>
      <dl className="complexity">
        <div><dt>Time</dt><dd>{ex.time}</dd></div>
        <div><dt>Space</dt><dd>{ex.space}</dd></div>
      </dl>
      {ex.pitfalls.length > 0 && (
        <>
          <h3>Watch out for</h3>
          <ul>{ex.pitfalls.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </>
      )}
    </section>
  );
}

function MyNote({ id }: { id: string }) {
  const save = useSave();
  const saved = save?.notes[id] ?? '';
  const [text, setText] = useState(saved);
  const [status, setStatus] = useState<'idle' | 'saved'>('idle');

  useEffect(() => setText(saved), [id, saved]);

  useEffect(() => {
    if (text === saved) return;
    const t = setTimeout(() => {
      saveNote(id, text);
      setStatus('saved');
    }, 600);
    return () => clearTimeout(t);
  }, [text, saved, id]);

  return (
    <section className="block">
      <label htmlFor={`note-${id}`}><h2>My note</h2></label>
      <p className="small muted">The idea in your own words. Writing it helps you remember it. Saved on this device.</p>
      <textarea
        id={`note-${id}`}
        value={text}
        rows={3}
        placeholder="e.g. Sort by start, then merge while the next start ≤ current end."
        onChange={(e) => {
          setText(e.target.value);
          setStatus('idle');
        }}
        onKeyDown={(e) => e.stopPropagation()}
      />
      <p className="small muted" aria-live="polite">{status === 'saved' ? 'Saved' : '\u00a0'}</p>
    </section>
  );
}

function Solutions({ p }: { p: Problem }) {
  const [tab, setTab] = useState(0);
  useEffect(() => setTab(0), [p.id]);
  if (!p.solutions.length) {
    return (
      <section className="block">
        <h2>My solution</h2>
        <p className="muted">No code saved for this problem.</p>
      </section>
    );
  }
  const s = p.solutions[Math.min(tab, p.solutions.length - 1)];
  return (
    <section className="block">
      <div className="row between">
        <h2>My solution</h2>
        <button className="btn btn-ghost btn-small" onClick={() => navigator.clipboard?.writeText(s.code)}>Copy</button>
      </div>
      {p.solutions.length > 1 && (
        <div role="tablist" className="tabs">
          {p.solutions.map((x, i) => (
            <button key={x.file} role="tab" aria-selected={i === tab} onClick={() => setTab(i)}>{x.lang} · {x.file}</button>
          ))}
        </div>
      )}
      <pre className="code" tabIndex={0} aria-label={`${s.lang} solution`}><code>{s.code}</code></pre>
    </section>
  );
}
