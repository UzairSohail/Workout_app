import { describe, expect, it } from 'vitest';
import { addSet, removeExercise, removeSet, workSets } from './planEdit';
import type { LoggedExercise } from '../types';

const ex = (id: string, sets = 3, link = false): LoggedExercise => ({
  exerciseId: id, repMin: 8, repMax: 12, rest: 90,
  sets: [{ weight: 20, reps: null, type: 'warmup', done: false },
    ...Array.from({ length: sets }, () => ({ weight: 50, reps: null, type: 'working' as const, done: false }))],
  ...(link ? { supersetWithNext: true } : {}),
});

describe('plan edits', () => {
  it('adds and removes working sets, never warm-ups, keeping one', () => {
    const more = addSet(ex('a'));
    expect(workSets(more)).toBe(4);
    expect(more.sets[4].weight).toBe(50);
    let one = ex('a', 1);
    one = removeSet(one);
    expect(workSets(one)).toBe(1);
    expect(one.sets[0].type).toBe('warmup');
    expect(workSets(removeSet(ex('a')))).toBe(2);
  });

  it('removing the end of a superset unlinks the one before it', () => {
    const list = [ex('a', 3, true), ex('b'), ex('c')];
    const out = removeExercise(list, 1);
    expect(out.map((e) => e.exerciseId)).toEqual(['a', 'c']);
    expect(out[0].supersetWithNext).toBeUndefined();
  });

  it('removing the middle of a three-way superset keeps the rest linked', () => {
    const list = [ex('a', 3, true), ex('b', 3, true), ex('c')];
    const out = removeExercise(list, 1);
    expect(out[0].supersetWithNext).toBe(true);
    expect(out.map((e) => e.exerciseId)).toEqual(['a', 'c']);
  });
});
