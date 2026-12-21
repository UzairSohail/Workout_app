import type { Exercise } from '../types';

/** Assisted pull-ups, dips and the like: the weight is help, so less of it means stronger. */
const ASSISTED = /assist/i;

/** Custom exercises have random ids, so their names are remembered here when the library loads. */
const customAssisted = new Set<string>();

export function isAssisted(exerciseId: string, ex?: Pick<Exercise, 'name'>): boolean {
  return ASSISTED.test(exerciseId) || customAssisted.has(exerciseId) || (!!ex && ASSISTED.test(ex.name));
}

/** Remembers which exercises (custom ones included) are assisted. */
export function noteAssisted(exercises: Pick<Exercise, 'id' | 'name'>[]) {
  for (const e of exercises) if (ASSISTED.test(e.name)) customAssisted.add(e.id);
}

/** Whether `a` is a better weight than `b` for this exercise (lighter for assisted, heavier for the rest). */
export const betterWeight = (assisted: boolean, a: number, b: number) => (assisted ? a < b : a > b);
