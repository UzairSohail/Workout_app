import { describe, expect, it } from 'vitest';
import type { Exercise, LoggedExercise, LoggedSet, Settings, Workout } from '../types';
import { isAssisted, noteAssisted } from './assisted';
import { deloadExercise } from './deload';
import { suggest } from './progression';
import { workoutPrs } from './records';
import { recordsFor, sessionPrs, workoutVolume } from './stats';
import { startingWeight } from './startWeight';
import { wantsWarmup } from './warmup';

const ID = 'x_Assisted_Pull_Up';
const set = (weight: number, reps: number): LoggedSet => ({ weight, reps, type: 'working', done: true });
const session = (sets: LoggedSet[], exerciseId = ID): LoggedExercise => ({ exerciseId, repMin: 8, repMax: 12, rest: 90, sets });
const workout = (t: number, sets: LoggedSet[], exerciseId = ID): Workout => ({
  id: String(t), name: 'w', startedAt: t, finishedAt: t + 1, exercises: [session(sets, exerciseId)],
});
const machine: Exercise = {
  id: ID, name: 'Assisted Pull-Up', category: 'strength', equipment: 'machine', level: 'intermediate',
  mechanic: 'compound', primaryMuscles: ['lats'], secondaryMuscles: [], instructions: [], images: [],
};

describe('assisted exercises', () => {
  it('knows assisted exercises by id, and custom ones by name', () => {
    expect(isAssisted('x_Assisted_Dip')).toBe(true);
    expect(isAssisted('Band_Assisted_Pull-Up')).toBe(true);
    expect(isAssisted('x_Pull_Up')).toBe(false);
    expect(isAssisted('custom-abc')).toBe(false);
    noteAssisted([{ id: 'custom-abc', name: 'My assisted dip' }]);
    expect(isAssisted('custom-abc')).toBe(true);
  });

  it('takes assistance off when every set hits the top of the range', () => {
    const s = suggest([session([set(30, 12), set(30, 12)])], 8, 12, 5, 'kg', null, true);
    expect(s.kind).toBe('increase');
    expect(s.weight).toBe(25);
    expect(s.message).toMatch(/Drop the assistance to 25 kg/);
  });

  it('suggests no assistance once the last step is reached', () => {
    const s = suggest([session([set(5, 12), set(5, 12)])], 8, 12, 5, 'kg', null, true);
    expect(s.weight).toBe(0);
    expect(s.message).toMatch(/no assistance/);
  });

  it('adds assistance back when the reps fall short', () => {
    const s = suggest([session([set(20, 5), set(20, 4)]), session([set(25, 10), set(25, 9)])], 8, 12, 5, 'kg', null, true);
    expect(s.kind).toBe('deload');
    expect(s.weight).toBe(25);
  });

  it('adds one step of assistance for a small miss with nothing easier before', () => {
    const s = suggest([session([set(20, 7), set(20, 8)])], 8, 12, 5, 'kg', null, true);
    expect(s.weight).toBe(25);
  });

  it('judges the set with the least assistance', () => {
    const s = suggest([session([set(30, 12), set(25, 9)])], 8, 12, 5, 'kg', null, true);
    expect(s.kind).toBe('hold');
    expect(s.weight).toBe(25);
    expect(s.reps).toBe(10);
  });

  it('counts less assistance as the record, with no 1RM or volume', () => {
    const r = recordsFor(ID, [workout(1, [set(40, 10)]), workout(2, [set(30, 8), set(35, 10)]), workout(3, [set(30, 10)])]);
    expect(r.assisted).toBe(true);
    expect(r.maxWeight).toBe(30);
    expect(r.maxWeightReps).toBe(10);
    expect(r.maxWeightDate).toBe(3);
    expect(r.bestE1rm).toBe(0);
    expect(r.maxVolume).toBe(0);
  });

  it('celebrates less assistance, not more', () => {
    const prev = recordsFor(ID, [workout(1, [set(30, 10)])]);
    const prs = sessionPrs([set(40, 12), set(30, 11), set(25, 8), set(25, 8)], prev, true);
    expect(prs).toEqual([[], ['reps'], ['assist'], []]);
    const today = workout(2, [set(35, 12)]);
    expect(workoutPrs(today, [workout(1, [set(30, 10)]), today])).toEqual([]);
  });

  it('leaves assisted sets out of workout volume', () => {
    expect(workoutVolume(workout(1, [set(30, 10)]))).toBe(0);
  });

  it('deloads with more assistance, has no strength guess and no warm-ups', () => {
    const d = deloadExercise(session([set(30, 10), set(30, 10)]), 5, 'kg');
    expect(d.sets.map((s) => s.weight)).toEqual([35]);
    const settings = { bodyWeight: 80, units: 'kg' } as Settings;
    expect(startingWeight(machine, settings)).toBeNull();
    expect(wantsWarmup(machine, true)).toBe(false);
  });
});
