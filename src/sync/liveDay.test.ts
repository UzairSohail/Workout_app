import { describe, expect, it } from 'vitest';
import { applyOps, diffOps, liveCode, plain } from './liveDay';
import type { LoggedExercise, Workout } from '../types';

const set = (done = false) => ({ weight: done ? 50 : null, reps: done ? 8 : null, type: 'working' as const, done });
const ex = (exerciseId: string, n = 2, done = 0, o: Partial<LoggedExercise> = {}): LoggedExercise =>
  ({ exerciseId, repMin: 8, repMax: 12, rest: 90, sets: Array.from({ length: n }, (_, i) => set(i < done)), ...o });
const w = (exercises: LoggedExercise[]): Workout => ({ id: 'w', name: 'Push', startedAt: 0, exercises });

describe('live split day', () => {
  it('a swap on an exercise already started here goes in after it', () => {
    const ops = diffOps(plain(w([ex('a'), ex('b')])), plain(w([ex('a'), ex('c')])), 'x');
    expect(ops).toMatchObject([{ op: 'swap', from: 'b' }]);
    expect(applyOps(w([ex('a'), ex('b', 2, 1)]), ops).exercises.map((e) => e.exerciseId)).toEqual(['a', 'b', 'c']);
    expect(applyOps(w([ex('a'), ex('b')]), ops).exercises.map((e) => e.exerciseId)).toEqual(['a', 'c']);
  });

  it('set counts never drop done sets, and supersets stay tidy on removal', () => {
    const ops = diffOps(plain(w([ex('a', 3), ex('b')])), plain(w([ex('a', 1)])), 'x');
    const out = applyOps(w([ex('a', 3, 2), ex('b', 2, 0, { supersetWithNext: true }), ex('c')].map((e, i) => (i === 0 ? { ...e, supersetWithNext: true } : e))), ops);
    expect(out.exercises[0].sets.filter((s) => s.done)).toHaveLength(2);
    expect(out.exercises.map((e) => e.exerciseId)).toEqual(['a', 'c']);
  });

  it('both phones name the same day on the same date alike', () => {
    const t = new Date(2026, 11, 12, 18).getTime();
    expect(liveCode('ABCD2345', 'd1', t)).toBe(liveCode('ABCD2345', 'd1', t + 3600e3));
    expect(liveCode('ABCD2345', 'd1', t)).not.toBe(liveCode('ABCD2345', 'd1', t + 86400e3));
  });
});
