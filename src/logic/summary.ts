import type { Workout } from '../types';
import { countedSets, workoutVolume } from './stats';

/** The last finished workout before `w` of the same program day, or else with the same name. */
export function previousLike(w: Workout, finished: Workout[]): Workout | undefined {
  const before = finished
    .filter((x) => x.id !== w.id && x.finishedAt && x.startedAt < w.startedAt)
    .sort((a, b) => b.startedAt - a.startedAt);
  if (w.programId && w.dayId) {
    const same = before.find((x) => x.programId === w.programId && x.dayId === w.dayId);
    if (same) return same;
  }
  const name = w.name.trim().toLowerCase();
  return name ? before.find((x) => x.name.trim().toLowerCase() === name) : undefined;
}

export const workingSets = (w: Workout) => w.exercises.reduce((a, e) => a + countedSets(e.sets).length, 0);
/** A gap this long between the last set and Finish means the workout was left open, not still going. */
export const IDLE_FINISH_MS = 30 * 60000;

/** When the last set inside the workout's own time was ticked, if sets carry times. */
export function lastSetAt(w: Pick<Workout, 'startedAt' | 'finishedAt' | 'exercises'>): number | undefined {
  const end = w.finishedAt ?? Infinity;
  let last: number | undefined;
  for (const e of w.exercises) for (const s of e.sets) {
    if (s.done && s.doneAt != null && s.doneAt >= w.startedAt && s.doneAt <= end && (last == null || s.doneAt > last)) last = s.doneAt;
  }
  return last;
}

/**
 * When a workout really ended: Finish time, or a few minutes after the last set when Finish came much
 * later (the app was left open overnight, so a Legs day read "26 h 2 min").
 */
export function effectiveEnd(w: Pick<Workout, 'startedAt' | 'finishedAt' | 'exercises'>, end = w.finishedAt): number | undefined {
  if (end == null) return undefined;
  const last = lastSetAt({ ...w, finishedAt: end });
  return last != null && end - last > IDLE_FINISH_MS ? last + 2 * 60000 : end;
}

export const durationMs = (w: Workout) => Math.max(0, (effectiveEnd(w) ?? w.startedAt) - w.startedAt);

export interface Change { now: number; before: number; diff: number; pct: number | null }

const change = (now: number, before: number): Change => ({
  now, before, diff: now - before, pct: before > 0 ? Math.round(((now - before) / before) * 100) : null,
});

export interface Comparison {
  prev: Workout;
  volume: Change;
  sets: Change;
  duration: Change;
}

export function compareWorkouts(w: Workout, prev: Workout): Comparison {
  return {
    prev,
    volume: change(workoutVolume(w), workoutVolume(prev)),
    sets: change(workingSets(w), workingSets(prev)),
    duration: change(durationMs(w), durationMs(prev)),
  };
}
