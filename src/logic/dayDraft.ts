/**
 * Changes made to today's split day in the plan preview. Kept on this phone until that day is started,
 * so the Today "Start" button starts the edited version instead of building the day again.
 */
import { useSyncExternalStore } from 'react';
import type { Program, Workout } from '../types';

export type DayDraft = {
  programId: string;
  dayId: string;
  /** The workout as it will start: exercises, sets, weights, supersets. */
  workout: Workout;
  /** Program with rotated exercises, saved when the draft starts (only if the program hasn't changed since). */
  rotatedProgram?: Program;
  /** The program's days when the draft was made, to tell if the split was edited since. */
  daysKey: string;
  savedAt: number;
};

const KEY = 'workout.dayDraft';
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: DayDraft | undefined } = { raw: null, value: undefined };

function read(): DayDraft | undefined {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* private mode */ }
  if (raw === cache.raw) return cache.value;
  let value: DayDraft | undefined;
  try { value = raw ? (JSON.parse(raw) as DayDraft) : undefined; } catch { value = undefined; }
  cache = { raw, value };
  return value;
}

function emit() { listeners.forEach((f) => f()); }

export const daysKey = (p: Program) => JSON.stringify(p.days);

export function saveDayDraft(d: Omit<DayDraft, 'savedAt'>) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...d, savedAt: Date.now() })); } catch { /* private mode */ }
  emit();
}

export function clearDayDraft() {
  try { localStorage.removeItem(KEY); } catch { /* private mode */ }
  emit();
}

/**
 * The draft for this program's next day, if it still applies: same program and day, and that day
 * hasn't been done since the draft was saved.
 */
export function draftFor(d: DayDraft | undefined, programId: string | undefined, dayId: string | undefined, finished: Workout[] | undefined): DayDraft | undefined {
  if (!d || !programId || !dayId || d.programId !== programId || d.dayId !== dayId) return undefined;
  if (finished?.some((w) => w.programId === programId && w.dayId === dayId && w.startedAt >= d.savedAt)) return undefined;
  return d;
}

function subscribe(f: () => void) {
  listeners.add(f);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) f(); };
  window.addEventListener('storage', onStorage);
  return () => { listeners.delete(f); window.removeEventListener('storage', onStorage); };
}

export function useDayDraft(): DayDraft | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}
