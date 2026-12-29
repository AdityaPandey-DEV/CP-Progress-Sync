'use client';
import { useEffect, useState } from 'react';
import type { Problem, ProblemSummary } from './types';

type Index = { version: string; builtAt: string; problems: ProblemSummary[] };

let indexPromise: Promise<Index> | null = null;
const problemCache = new Map<string, Promise<Problem>>();

const getJSON = async <T,>(url: string): Promise<T> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.status === 404 ? 'not-found' : `HTTP ${res.status}`);
  return res.json();
};

export const loadIndex = () => (indexPromise ??= getJSON<Index>('/data/index.json').catch((e) => ((indexPromise = null), Promise.reject(e))));

export function loadProblem(id: string) {
  if (!problemCache.has(id)) {
    const p = getJSON<Problem>(`/data/p/${encodeURIComponent(id)}.json`);
    p.catch(() => problemCache.delete(id));
    problemCache.set(id, p);
  }
  return problemCache.get(id)!;
}

type Async<T> = { data: T | null; error: string | null };

export function useIndex(): Async<Index> {
  const [s, set] = useState<Async<Index>>({ data: null, error: null });
  useEffect(() => {
    loadIndex().then(
      (data) => set({ data, error: null }),
      (e) => set({ data: null, error: offlineMessage(e) }),
    );
  }, []);
  return s;
}

export function useProblem(id: string | null): Async<Problem> & { loading: boolean } {
  const [s, set] = useState<Async<Problem> & { for: string | null }>({ data: null, error: null, for: null });
  useEffect(() => {
    if (!id) return;
    let live = true;
    loadProblem(id).then(
      (data) => live && set({ data, error: null, for: id }),
      (e) => live && set({ data: null, error: e.message === 'not-found' ? 'This problem does not exist.' : offlineMessage(e), for: id }),
    );
    // Warm the cache for the next tap.
    return () => {
      live = false;
    };
  }, [id]);
  const current = s.for === id;
  return { data: current ? s.data : null, error: current ? s.error : null, loading: !!id && !current };
}

const offlineMessage = (e: unknown) =>
  typeof navigator !== 'undefined' && !navigator.onLine
    ? 'You are offline and this has not been saved for offline use yet. Go to Settings → Save all for offline when you are back online.'
    : `Could not load data (${e instanceof Error ? e.message : 'unknown error'}). Check your connection and try again.`;
