'use client';
import { useEffect, useState } from 'react';

/** Registers the offline service worker and tells the user when a new version is ready. */
export function ServiceWorker() {
  const [update, setUpdate] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || location.hostname === 'localhost') return;
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      const watch = (w: ServiceWorker | null) =>
        w?.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) setUpdate(reg);
        });
      if (reg.waiting && navigator.serviceWorker.controller) setUpdate(reg);
      reg.addEventListener('updatefound', () => watch(reg.installing));
    });
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!reloading) {
        reloading = true;
        location.reload();
      }
    });
  }, []);

  if (!update) return null;
  return (
    <div className="toast" role="status">
      A new version is ready.
      <button className="btn btn-small" onClick={() => update.waiting?.postMessage('skip-waiting')}>Reload</button>
    </div>
  );
}
