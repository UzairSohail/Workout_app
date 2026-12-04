/** Small edits to a workout before it starts: more or fewer sets, or dropping an exercise. */
import type { LoggedExercise } from '../types';

export const workSets = (le: LoggedExercise) => le.sets.filter((s) => s.type !== 'warmup').length;

/** Adds a working set copied from the last one. */
export function addSet(le: LoggedExercise): LoggedExercise {
  const work = le.sets.filter((s) => s.type !== 'warmup');
  const last = work[work.length - 1] ?? le.sets[le.sets.length - 1];
  const fresh = last
    ? { ...last, done: false, reps: null, type: last.type === 'warmup' ? 'working' as const : last.type }
    : { weight: null, reps: null, type: 'working' as const, done: false };
  return { ...le, sets: [...le.sets, fresh] };
}

/** Takes off the last working set, keeping at least one. */
export function removeSet(le: LoggedExercise): LoggedExercise {
  if (workSets(le) <= 1) return le;
  let i = le.sets.length - 1;
  while (i >= 0 && le.sets[i].type === 'warmup') i--;
  return { ...le, sets: le.sets.filter((_, j) => j !== i) };
}

/** Drops exercise i. A superset that loses its last member stops linking into the next exercise. */
export function removeExercise(list: LoggedExercise[], i: number): LoggedExercise[] {
  const next = list.map((e) => ({ ...e }));
  if (i > 0 && next[i - 1].supersetWithNext && !next[i].supersetWithNext) delete next[i - 1].supersetWithNext;
  next.splice(i, 1);
  if (next.length) delete next[next.length - 1].supersetWithNext;
  return next;
}
