import { describe, expect, it } from 'vitest';
import { setReps, setWeight } from './carrySets';
import type { LoggedSet } from '../types';

const set = (p: Partial<LoggedSet> = {}): LoggedSet => ({ weight: null, reps: null, type: 'working', done: false, ...p });

describe('setWeight', () => {
  it('carries to later untouched sets, not done ones', () => {
    const s = [set({ weight: 50 }), set({ weight: 50, done: true }), set({ weight: 50 }), set({ weight: 40 }), set()];
    setWeight(s, 0, 60);
    expect(s.map((x) => x.weight)).toEqual([60, 50, 60, 40, 60]);
  });
});

describe('setReps', () => {
  it('carries to later sets with the same or blank reps, skipping done ones', () => {
    const s = [set({ reps: 10 }), set({ reps: 10, done: true }), set({ reps: 10 }), set({ reps: 8 }), set()];
    setReps(s, 0, 12);
    expect(s.map((x) => x.reps)).toEqual([12, 10, 12, 8, 12]);
  });
  it('never changes earlier sets', () => {
    const s = [set({ reps: 10 }), set({ reps: 10 }), set({ reps: 10 })];
    setReps(s, 1, 6);
    expect(s.map((x) => x.reps)).toEqual([10, 6, 6]);
  });
  it('keeps warm-up and working sets apart', () => {
    const s = [set({ type: 'warmup' }), set({ type: 'warmup' }), set(), set()];
    setReps(s, 0, 15);
    expect(s.map((x) => x.reps)).toEqual([15, 15, null, null]);
    setReps(s, 2, 8);
    expect(s.map((x) => x.reps)).toEqual([15, 15, 8, 8]);
  });
  it('leaves AMRAP sets and different prescribed targets alone', () => {
    const s = [set({ target: 5 }), set({ target: 5 }), set({ target: 3 }), set({ target: 5, amrap: true })];
    setReps(s, 0, 6);
    expect(s.map((x) => x.reps)).toEqual([6, 6, null, null]);
  });
  it('works for seconds on timed sets', () => {
    const s = [set({ reps: 30 }), set({ reps: 30 }), set()];
    setReps(s, 0, 45);
    expect(s.map((x) => x.reps)).toEqual([45, 45, 45]);
  });
});
