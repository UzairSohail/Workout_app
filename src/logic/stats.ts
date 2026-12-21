import type { LoggedSet, Workout } from '../types';
import { isAssisted } from './assisted';

export const LOWER_BODY = new Set([
  'quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors', 'lower back',
]);

/** Epley estimated one-rep max. */
export function e1rm(weight: number, reps: number): number {
  if (reps <= 0 || weight <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

/** Completed, non-warm-up sets with both numbers entered. */
export function countedSets(sets: LoggedSet[]): { weight: number; reps: number }[] {
  return sets
    .filter((s) => s.done && s.type !== 'warmup' && s.reps != null && s.reps > 0)
    .map((s) => ({ weight: s.weight ?? 0, reps: s.reps! }));
}

export function setVolume(sets: LoggedSet[]): number {
  return countedSets(sets).reduce((acc, s) => acc + s.weight * s.reps, 0);
}

export function workoutVolume(w: Workout): number {
  // Timed sets store seconds in reps, and assisted weight is help, so neither counts toward volume.
  return w.exercises.reduce((acc, e) => acc + (e.mode === 'time' || isAssisted(e.exerciseId) ? 0 : setVolume(e.sets) * (e.perSide ? 2 : 1)), 0);
}

export interface Records {
  /** Heaviest weight; for an assisted exercise the least assistance (Infinity before any set). */
  maxWeight: number;
  maxWeightReps: number;
  bestE1rm: number;
  maxReps: number;
  maxVolume: number;
  maxWeightDate?: number;
  bestE1rmDate?: number;
  maxRepsDate?: number;
  maxVolumeDate?: number;
  /** Assisted exercise: less weight is better, and 1RM and volume aren't tracked. */
  assisted?: boolean;
}

export const emptyRecords = (): Records => ({
  maxWeight: 0, maxWeightReps: 0, bestE1rm: 0, maxReps: 0, maxVolume: 0,
});

/** Personal records for one exercise across the given (finished) workouts. */
export function recordsFor(exerciseId: string, workouts: Workout[]): Records {
  const assisted = isAssisted(exerciseId);
  const r = assisted ? { ...emptyRecords(), maxWeight: Infinity, assisted } : emptyRecords();
  for (const w of workouts) {
    for (const e of w.exercises) {
      if (e.exerciseId !== exerciseId) continue;
      const sets = countedSets(e.sets);
      for (const s of sets) {
        const better = assisted ? s.weight < r.maxWeight : s.weight > r.maxWeight;
        if (better || (s.weight === r.maxWeight && s.reps > r.maxWeightReps)) {
          r.maxWeight = s.weight;
          r.maxWeightReps = s.reps;
          r.maxWeightDate = w.startedAt;
        }
        const est = assisted ? 0 : e1rm(s.weight, s.reps);
        if (est > r.bestE1rm) {
          r.bestE1rm = est;
          r.bestE1rmDate = w.startedAt;
        }
        if (s.reps > r.maxReps) {
          r.maxReps = s.reps;
          r.maxRepsDate = w.startedAt;
        }
      }
      const vol = assisted ? 0 : sets.reduce((a, s) => a + s.weight * s.reps, 0);
      if (vol > r.maxVolume) {
        r.maxVolume = vol;
        r.maxVolumeDate = w.startedAt;
      }
    }
  }
  return r;
}

export type PrKind = 'weight' | 'e1rm' | 'reps' | 'assist';

/**
 * Which records a single set beats, compared with previous records.
 * A first-ever set is not counted as a PR. Bodyweight sets only count rep PRs.
 * Assisted exercises count less assistance, or more reps at the least assistance so far.
 */
export function setPrs(set: LoggedSet, prev: Records, hasHistory: boolean): PrKind[] {
  if (!hasHistory || !set.done || set.type === 'warmup' || !set.reps) return [];
  const weight = set.weight ?? 0;
  const out: PrKind[] = [];
  if (prev.assisted) {
    if (weight < prev.maxWeight - 1e-9) out.push('assist');
    else if (Math.abs(weight - prev.maxWeight) < 1e-9 && set.reps > prev.maxWeightReps) out.push('reps');
  } else if (weight > 0) {
    if (weight > prev.maxWeight + 1e-9) out.push('weight');
    if (e1rm(weight, set.reps) > prev.bestE1rm + 1e-9) out.push('e1rm');
  } else if (set.reps > prev.maxReps) {
    out.push('reps');
  }
  return out;
}

/**
 * PRs for each set of one exercise in a session. Records are raised as the session goes,
 * so a set only counts if it beats both history and the earlier sets of the same session.
 */
export function sessionPrs(sets: LoggedSet[], prev: Records, hasHistory: boolean): PrKind[][] {
  const r = { ...prev };
  return sets.map((s) => {
    const prs = setPrs(s, r, hasHistory);
    if (s.done && s.type !== 'warmup' && s.reps && r.assisted) {
      const weight = s.weight ?? 0;
      if (weight < r.maxWeight - 1e-9) { r.maxWeight = weight; r.maxWeightReps = s.reps; }
      else if (Math.abs(weight - r.maxWeight) < 1e-9) r.maxWeightReps = Math.max(r.maxWeightReps, s.reps);
      r.maxReps = Math.max(r.maxReps, s.reps);
    } else if (s.done && s.type !== 'warmup' && s.reps) {
      const weight = s.weight ?? 0;
      r.maxWeight = Math.max(r.maxWeight, weight);
      r.bestE1rm = Math.max(r.bestE1rm, e1rm(weight, s.reps));
      if (weight <= 0) r.maxReps = Math.max(r.maxReps, s.reps);
    }
    return prs;
  });
}
