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
  it("is built from this phone's own settings, like a split of its own", async () => {
    await updateSettings({ sessionSize: 'exercises', sessionExercises: 10, coreFinisher: true });
    const ids = (p: Program) => buildWorkout({ program: p, day: push }, byId).then((b) => b.workout.exercises.map((e) => e.exerciseId));
    expect((await ids(own)).length).toBeGreaterThan(push.exercises.length);
    expect((await ids({ ...own, shareCode: 'ABCD2345' })).length).toBe((await ids(own)).length);
  });
});

describe('a workout shared with Share with partner', () => {
  it('starts with the exact exercises, order and sets, whatever the partner\'s settings', async () => {
    await updateSettings({ sessionSize: 'exercises', sessionExercises: 3, coreFinisher: true, warmups: false });
    const mine = (await buildWorkout({ program: { ...own, id: 'mine2' }, day: push }, byId)).workout;
    const theirs = (await buildWorkout({ copyOf: { ...mine, shareCode: 'WXYZ2345' } }, byId)).workout;
    const shape = (w: typeof mine) => w.exercises.map((e) => [e.exerciseId, e.sets.filter((s) => s.type !== 'warmup').length]);
    expect(shape(theirs)).toEqual(shape(mine));
  });
});
