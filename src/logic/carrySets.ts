import type { LoggedSet } from '../types';

/**
 * Set a set's weight and carry it to later sets that aren't ticked off yet
 * and still had the old value (or were blank).
 */
export function setWeight(sets: LoggedSet[], si: number, kg: number | null): void {
  const old = sets[si].weight;
  sets[si].weight = kg;
  for (let j = si + 1; j < sets.length; j++) {
    if (!sets[j].done && (sets[j].weight === old || sets[j].weight == null)) sets[j].weight = kg;
  }
}

/**
 * Same as setWeight but for reps (or seconds on a timed exercise, or reps per
 * side on a per-side one: the edited set and the later ones share the unit).
 * Extra rules so planned sets aren't overwritten: only sets of the same type
 * (a warm-up's reps don't spill into working sets), never an AMRAP set, and a
 * blank set only when it has no different prescribed target (pyramids, 5/3/1).
 */
export function setReps(sets: LoggedSet[], si: number, reps: number | null): void {
  const edited = sets[si];
  const old = edited.reps;
  edited.reps = reps;
  for (let j = si + 1; j < sets.length; j++) {
    const s = sets[j];
    if (s.done || s.amrap || s.type !== edited.type) continue;
    const blankAndFree = s.reps == null && (s.target == null || s.target === edited.target);
    if ((old != null && s.reps === old) || blankAndFree) s.reps = reps;
  }
}
