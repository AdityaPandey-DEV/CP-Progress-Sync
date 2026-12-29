'use client';
// Progress, notes and settings, saved in this browser's localStorage.
// Nothing is sent to a server. Use Settings → Export to move it to another device.
import { useSyncExternalStore } from 'react';
import { schedule, today } from './srs.js';
import type { Card, Rating } from './types';

const KEY = 'cp-revision:v1';

export type SaveData = {
  version: 1;
  progress: Record<string, Card>;
  notes: Record<string, string>;
  log: Record<string, { reviewed: number; new: number }>;
  settings: { newPerDay: number };
};

const empty = (): SaveData => ({ version: 1, progress: {}, notes: {}, log: {}, settings: { newPerDay: 10 } });

let state: SaveData = empty();
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...empty(), ...JSON.parse(raw) };
  } catch {
    // Corrupt or blocked storage: start fresh rather than crash.
  }
  // Keep tabs in sync: reviewing on one tab updates the others.
  window.addEventListener('storage', (e) => {
    if (e.key === KEY && e.newValue) {
      state = { ...empty(), ...JSON.parse(e.newValue) };
      listeners.forEach((l) => l());
    }
  });
}

function commit(next: SaveData) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    alert('Could not save your progress. Your browser storage may be full or turned off.');
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  load();
  listeners.add(l);
  return () => listeners.delete(l);
};
const SERVER = empty();

/** Returns null until the saved data has loaded in the browser, so pages can show a placeholder. */
export function useSave(): SaveData | null {
  const s = useSyncExternalStore(
    subscribe,
    () => (load(), state),
    () => SERVER,
  );
  return s === SERVER ? null : s;
}

export function rate(id: string, rating: Rating) {
  const day = today();
  const wasNew = !state.progress[id];
  const card = schedule(state.progress[id] ?? null, rating, day) as Card;
  const log = state.log[day] ?? { reviewed: 0, new: 0 };
  commit({
    ...state,
    progress: { ...state.progress, [id]: card },
    log: { ...state.log, [day]: { reviewed: log.reviewed + 1, new: log.new + (wasNew ? 1 : 0) } },
  });
  return card;
}

export function forget(id: string) {
  const { [id]: _, ...rest } = state.progress;
  commit({ ...state, progress: rest });
}

export function saveNote(id: string, text: string) {
  const notes = { ...state.notes };
  if (text.trim()) notes[id] = text;
  else delete notes[id];
  commit({ ...state, notes });
}

export function setNewPerDay(n: number) {
  commit({ ...state, settings: { ...state.settings, newPerDay: n } });
}

export function exportData(): string {
  return JSON.stringify({ ...state, exportedAt: new Date().toISOString() }, null, 2);
}

/** Merges a backup into the current data. For each problem the more recently reviewed card wins. */
export function importData(text: string): { cards: number; notes: number } {
  const incoming = JSON.parse(text) as Partial<SaveData>;
  if (incoming.version !== 1 || typeof incoming.progress !== 'object') {
    throw new Error('This file is not a CP Revision backup.');
  }
  const progress = { ...state.progress };
  for (const [id, card] of Object.entries(incoming.progress ?? {})) {
    const mine = progress[id];
    if (!mine || (card.last ?? '') > (mine.last ?? '')) progress[id] = card;
  }
  const notes = { ...state.notes, ...(incoming.notes ?? {}) };
  const log = { ...state.log };
  for (const [day, l] of Object.entries(incoming.log ?? {})) {
    const m = log[day];
    log[day] = m ? { reviewed: Math.max(m.reviewed, l.reviewed), new: Math.max(m.new, l.new) } : l;
  }
  commit({ ...state, progress, notes, log });
  return { cards: Object.keys(incoming.progress ?? {}).length, notes: Object.keys(incoming.notes ?? {}).length };
}

export function resetAll() {
  commit(empty());
}

/** Days in a row, ending today or yesterday, with at least one review. */
export function streak(log: SaveData['log']): number {
  let n = 0;
  const d = new Date();
  if (!log[today(d)]) d.setDate(d.getDate() - 1);
  while (log[today(d)]?.reviewed) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
