import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { updateSettings } from '../db';
import { BUILT_IN_PROGRAMS } from '../programs';
import { buildWorkout } from './session';
import type { Exercise, Program } from '../types';

const ppl = BUILT_IN_PROGRAMS.find((p) => p.name === 'Push / Pull / Legs')!;
const push = ppl.days[0];
const own: Program = { ...ppl, id: 'mine', builtIn: false, createdAt: 0 };
// Any exercise the day or the fill-ins could use counts as known.
const byId = new Proxy(new Map<string, Exercise>(), {
  get: (m, k) => (k === 'has' ? () => true : k === 'get' ? (id: string) => ({ id, name: id, equipment: 'barbell', primaryMuscles: ['chest'], secondaryMuscles: [], category: 'strength', instructions: [], images: [] }) : Reflect.get(m, k)),
}) as unknown as Map<string, Exercise>;

describe('a shared split day', () => {
  it('starts exactly as the split has it, whatever this phone would add', async () => {
    await updateSettings({ sessionSize: 'exercises', sessionExercises: 10, coreFinisher: true });
    const ids = (p: Program) => buildWorkout({ program: p, day: push }, byId).then((b) => b.workout.exercises.map((e) => e.exerciseId));
    expect((await ids(own)).length).toBeGreaterThan(push.exercises.length);
    expect(await ids({ ...own, shareCode: 'ABCD2345' })).toEqual(push.exercises.map((e) => e.exerciseId));
  });
});
