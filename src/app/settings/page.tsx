'use client';
import { useEffect, useRef, useState } from 'react';
import { loadIndex } from '@/lib/data';
import { exportData, importData, resetAll, setNewPerDay, useSave } from '@/lib/store';

type BeforeInstall = Event & { prompt: () => Promise<void> };

export default function Settings() {
  const save = useSave();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [offline, setOffline] = useState<{ done: number; total: number } | null>(null);
  const [install, setInstall] = useState<BeforeInstall | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    setInstalled(window.matchMedia('(display-mode: standalone)').matches);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as BeforeInstall);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  if (!save) return <p className="muted pad">Loading…</p>;

  const download = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cp-revision-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg({ ok: true, text: 'Backup downloaded. Open Settings on your other device and choose Import.' });
  };

  const onImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const r = importData(await f.text());
      setMsg({ ok: true, text: `Imported ${r.cards} problems and ${r.notes} notes. Where both devices had the same problem, the latest review was kept.` });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Could not read that file.' });
    }
    if (file.current) file.current.value = '';
  };

  const saveOffline = async () => {
    if (!('caches' in window)) return setMsg({ ok: false, text: 'This browser cannot save data for offline use.' });
    const { problems } = await loadIndex();
    const cache = await caches.open('cp-data');
    setOffline({ done: 0, total: problems.length });
    let done = 0;
    let failed = 0;
    for (let i = 0; i < problems.length; i += 20) {
      await Promise.all(
        problems.slice(i, i + 20).map((p) =>
          cache.add(`/data/p/${encodeURIComponent(p.id)}.json`).then(
            () => done++,
            () => failed++,
          ),
        ),
      );
      setOffline({ done, total: problems.length });
    }
    setMsg(failed ? { ok: false, text: `${failed} problems could not be saved. Check your connection and try again.` } : { ok: true, text: 'Every problem is saved. The app now works without internet.' });
  };

  const cards = Object.keys(save.progress).length;
  const notes = Object.keys(save.notes).length;

  return (
    <div className="settings">
      <h1>Settings</h1>
      {msg && <p className={msg.ok ? 'notice' : 'error'} role="status">{msg.text}</p>}

      <section className="block">
        <h2>New problems per day</h2>
        <p className="small muted">How many problems you have not revised yet are added to each day, on top of the ones due.</p>
        <div className="chips" role="radiogroup" aria-label="New problems per day">
          {[5, 10, 15, 20, 30].map((n) => (
            <button key={n} role="radio" aria-checked={save.settings.newPerDay === n} onClick={() => setNewPerDay(n)}>{n}</button>
          ))}
        </div>
      </section>

      <section className="block">
        <h2>Use it on your phone</h2>
        {installed ? (
          <p>The app is installed on this device.</p>
        ) : install ? (
          <button className="btn" onClick={() => install.prompt().then(() => setInstall(null))}>Install app</button>
        ) : (
          <ul className="small">
            <li><strong>Android (Chrome):</strong> menu ⋮ → Add to Home screen / Install app.</li>
            <li><strong>iPhone (Safari):</strong> Share → Add to Home Screen.</li>
          </ul>
        )}
        <p className="small muted">Problems you open are kept for offline use. To save all of them now (about 4 MB):</p>
        <button className="btn btn-ghost" onClick={saveOffline} disabled={!!offline && offline.done < offline.total}>
          {offline && offline.done < offline.total ? `Saving ${offline.done} / ${offline.total}…` : 'Save all for offline'}
        </button>
      </section>

      <section className="block">
        <h2>Backup and move between devices</h2>
        <p className="small muted">
          Your progress ({cards} problems, {notes} notes) is stored only in this browser. Clearing browser data deletes it, so download a backup now and then.
        </p>
        <div className="row">
          <button className="btn" onClick={download}>Download backup</button>
          <button className="btn btn-ghost" onClick={() => file.current?.click()}>Import backup</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
        </div>
        <p className="small muted">
          To put your notes into the repo as checked explanations, run <code>npm run import-notes -- backup.json</code>.
        </p>
      </section>

      <section className="block danger">
        <h2>Start over</h2>
        <p className="small muted">Deletes all progress and notes on this device. Download a backup first.</p>
        <button
          className="btn btn-danger"
          onClick={() => {
            if (confirm(`Delete progress on ${cards} problems and ${notes} notes from this device? This cannot be undone.`)) {
              resetAll();
              setMsg({ ok: true, text: 'Everything on this device was reset.' });
            }
          }}
        >
          Delete all progress
        </button>
      </section>
    </div>
  );
}
