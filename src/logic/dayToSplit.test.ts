import { describe, expect, it } from 'vitest';
import 'fake-indexeddb/auto';
import { dayFromWorkout, differsFromDay, programWithDay, type DayOptions } from './dayToSplit';
import type { Day, LoggedExercise, LoggedSet, Program, Workout } from '../types';

const sets = (n: number, warm = 0): LoggedSet[] => [
  ...Array.from({ length: warm }, () => ({ weight: 20, reps: 10, type: 'warmup' as const, done: false })),
  ...Array.from({ length: n }, () => ({ weight: 60, reps: null, type: 'working' as const, done: false })),
];
const le = (exerciseId: string, n: number, o: Partial<LoggedExercise> = {}): LoggedExercise =>
  ({ exerciseId, repMin: 8, repMax: 12, rest: 90, sets: sets(n, 1), ...o });
const day: Day = {
  id: 'push', name: 'Push', exercises: [
    { exerciseId: 'Barbell_Bench_Press_-_Medium_Grip', sets: 4, repMin: 6, repMax: 8, rest: 150 },
    { exerciseId: 'Dumbbell_Flyes', sets: 3, repMin: 10, repMax: 12, rest: 60 },
    { exerciseId: 'Triceps_Pushdown', sets: 3, repMin: 10, repMax: 12, rest: 60 },
  ],
};
const workout = (exercises: LoggedExercise[]): Workout => ({ id: 'w', name: 'Push', programId: 'p', dayId: 'push', startedAt: 0, exercises });
const asBuilt = () => [
  le('Barbell_Bench_Press_-_Medium_Grip', 4, { repMin: 6, repMax: 8, rest: 150 }),
  le('Dumbbell_Flyes', 3, { repMin: 10, repMax: 12, rest: 90, supersetWithNext: true }),
  le('Triceps_Pushdown', 3, { repMin: 10, repMax: 12, rest: 90 }),
];
const o: DayOptions = { autoSupersets: true, coreFinisher: false };

describe('dayFromWorkout', () => {
  it('keeps fill-ins and catch-up additions when sharing (keepAuto), so the partner gets them', () => {
    const list = [...asBuilt(), le('EZ-Bar_Curl', 3, { focus: 'Added to fill your session' }), le('Preacher_Curl', 3, { focus: 'Added: biceps short head' })];
    const w = workout(list);
    expect(differsFromDay(day, w, o)).toBe(false);
    expect(differsFromDay(day, w, { ...o, keepAuto: true })).toBe(true);
    expect(dayFromWorkout(day, w, { ...o, keepAuto: true }).exercises.map((p) => p.exerciseId))
      .toEqual([...day.exercises.map((p) => p.exerciseId), 'EZ-Bar_Curl', 'Preacher_Curl']);
  });

  it('sees no change in a day started as planned (auto supersets and their rests aside)', () => {
    expect(differsFromDay(day, workout(asBuilt()), o)).toBe(false);
    expect(dayFromWorkout(day, workout(asBuilt()), o)).toEqual(day);
  });

  it('takes swaps, set changes, added and removed exercises', () => {
    const list = asBuilt();
    list[0] = le('Dumbbell_Bench_Press', 5, { repMin: 6, repMax: 8, rest: 150 });
    list.splice(2, 1);
    list.push(le('Cable_Crossover', 2, { rest: 60 }));
    const w = workout(list);
    expect(differsFromDay(day, w, o)).toBe(true);
    expect(dayFromWorkout(day, w, o).exercises).toEqual([
      { exerciseId: 'Dumbbell_Bench_Press', sets: 5, repMin: 6, repMax: 8, rest: 150 },
      { exerciseId: 'Dumbbell_Flyes', sets: 3, repMin: 10, repMax: 12, rest: 60 },
      { exerciseId: 'Cable_Crossover', sets: 2, repMin: 8, repMax: 12, rest: 60 },
    ]);
  });

  it('leaves out what the app adds on its own and keeps what the session size trimmed', () => {
    const list = asBuilt().slice(0, 2);
    list.push(le('Incline_Dumbbell_Press', 3, { focus: 'Added to fill your session' }));
    list.push(le('Cable_Crunch', 3, { focus: 'Added: abs missed on your last Push' }));
    list.push(le('Plank', 3, { mode: 'time', repMin: 30, repMax: 60 }));
    const out = dayFromWorkout(day, workout(list), { ...o, coreFinisher: true, trimmed: ['Triceps_Pushdown'] });
    expect(out).toEqual(day);
  });

  it('keeps planned sets through a deload week', () => {
    const list = asBuilt();
    list[0] = { ...list[0], sets: sets(2), deload: true };
    expect(differsFromDay(day, workout(list), o)).toBe(false);
  });

  it('keeps supersets the person set when auto supersets are off', () => {
    const out = dayFromWorkout(day, workout(asBuilt()), { ...o, autoSupersets: false });
    expect(out.exercises[1].supersetWithNext).toBe(true);
    expect(out.exercises[2].supersetWithNext).toBeUndefined();
  });

  it('replaces only that day in the split', () => {
    const other: Day = { id: 'pull', name: 'Pull', exercises: [] };
    const p: Program = { id: 'p', name: 'PPL', days: [day, other], createdAt: 0, shareCode: 'ABCD2345' };
    const list = asBuilt();
    list[1] = le('Cable_Crossover', 3, { repMin: 10, repMax: 12 });
    const next = programWithDay(p, 'push', workout(list), o);
    expect(next.days[1]).toBe(other);
    expect(next.days[0].exercises[1].exerciseId).toBe('Cable_Crossover');
    expect(next.shareCode).toBe('ABCD2345');
  });
});
