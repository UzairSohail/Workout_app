import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';

const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
  key: () => null,
  length: 0,
};

const { db, initDb, getSettings } = await import('../db');
const { cleanCode, joinProgram, joinShared, linkWorkout, shareProgram, shareWorkout, stopSharing, syncShared, showCode } = await import('./share');
import type { ShareRemote, SharedPlan } from './share';
import type { Program } from '../types';

/** One cloud both "phones" talk to; each phone gets a remote that acts as its account. */
function fakeCloud() {
  const docs = new Map<string, SharedPlan>();
  let clock = 0;
  const as = (uid: string): ShareRemote => ({
    async get(code) {
      const d = docs.get(code);
      return d ? structuredClone(d) : null;
    },
    async create(code, plan) {
      docs.set(code, { owner: uid, members: [uid], ...plan, version: String(++clock) });
    },
    async join(code) {
      const d = docs.get(code)!;
      if (!d.members.includes(uid)) d.members.push(uid);
    },
    async update(code, plan) {
      const d = docs.get(code)!;
      if (!d.members.includes(uid)) throw Object.assign(new Error('denied'), { code: 'permission-denied' });
      Object.assign(d, plan, { version: String(++clock) });
    },
    async remove(code) {
      docs.delete(code);
    },
  });
  return { docs, as };
}

/** Each phone is a separate database; switching saves and restores its rows. */
type Phone = { programs: Program[]; custom: unknown[]; settings: unknown[]; workouts: unknown[]; saved: unknown[]; storage: Map<string, string> };
const phones: Record<string, Phone> = {};
let current = '';
async function use(name: string) {
  if (current) {
    phones[current] = {
      programs: await db.programs.toArray(), custom: await db.customExercises.toArray(), settings: await db.settings.toArray(),
      workouts: await db.workouts.toArray(), saved: await db.savedWorkouts.toArray(),
      storage: new Map(mem),
    };
  }
  await db.delete();
  await db.open();
  await initDb();
  mem.clear();
  const p = phones[name];
  if (p) {
    await db.programs.bulkPut(p.programs);
    await db.customExercises.bulkPut(p.custom as never[]);
    await db.settings.bulkPut(p.settings as never[]);
    await db.workouts.bulkPut(p.workouts as never[]);
    await db.savedWorkouts.bulkPut(p.saved as never[]);
    p.storage.forEach((v, k) => mem.set(k, v));
  }
  current = name;
}

const plan = (): Program => ({
  id: 'ppl', name: 'PPL', createdAt: 1,
  days: [{ id: 'd1', name: 'Push', exercises: [{ exerciseId: 'my-press', sets: 3, repMin: 8, repMax: 12, rest: 90 }] }],
});

beforeEach(async () => {
  for (const k of Object.keys(phones)) delete phones[k];
  current = '';
  await use('nacho');
});

describe('shared splits', () => {
  it('codes are 8 easy characters and typing is forgiving', async () => {
    await db.programs.put(plan());
    const cloud = fakeCloud();
    const code = await shareProgram(cloud.as('a'), 'ppl');
    expect(code).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
    expect(cleanCode(` ${showCode(code).toLowerCase()} `)).toBe(code);
  });

  it('partner joins, gets the same exercises and custom exercises, and it becomes active', async () => {
    const cloud = fakeCloud();
    await db.programs.put(plan());
    await db.customExercises.put({ id: 'my-press', name: 'My press', primaryMuscles: ['chest'], custom: true } as never);
    const code = await shareProgram(cloud.as('a'), 'ppl');

    await use('wife');
    const got = await joinProgram(cloud.as('b'), 'b', showCode(code));
    expect(got.days).toEqual(plan().days);
    expect(got.shareCode).toBe(code);
    expect((await getSettings()).activeProgramId).toBe(got.id);
    expect(await db.customExercises.get('my-press')).toBeTruthy();
    expect(cloud.docs.get(code)!.members).toEqual(['a', 'b']);
  });

  it('edits on either phone reach the other; nothing else is shared', async () => {
    const cloud = fakeCloud();
    await db.programs.put(plan());
    const code = await shareProgram(cloud.as('a'), 'ppl');
    await use('wife');
    await joinProgram(cloud.as('b'), 'b', code);

    // Wife adds a set; it goes up, then comes down on Nacho's phone.
    const p = (await db.programs.get('ppl'))!;
    p.days[0].exercises[0].sets = 4;
    await db.programs.put(p);
    await syncShared(cloud.as('b'), 'b');
    await use('nacho');
    await syncShared(cloud.as('a'), 'a');
    expect((await db.programs.get('ppl'))!.days[0].exercises[0].sets).toBe(4);

    // Nacho renames a day; wife gets it.
    const q = (await db.programs.get('ppl'))!;
    q.days[0].name = 'Push A';
    await db.programs.put(q);
    await syncShared(cloud.as('a'), 'a');
    await use('wife');
    await syncShared(cloud.as('b'), 'b');
    const w = (await db.programs.get('ppl'))!;
    expect(w.days[0].name).toBe('Push A');
    expect(w.days[0].exercises[0].sets).toBe(4);
  });

  it('a second phone on the same account picks up the shared plan', async () => {
    const cloud = fakeCloud();
    await db.programs.put(plan());
    const code = await shareProgram(cloud.as('a'), 'ppl');
    const copy = (await db.programs.get('ppl'))!;
    await use('nacho-tablet');
    await db.programs.put(copy); // arrives through normal account sync
    cloud.docs.get(code)!.program = JSON.stringify({ ...plan(), name: 'PPL v2' });
    cloud.docs.get(code)!.version = '99';
    await syncShared(cloud.as('a'), 'a');
    expect((await db.programs.get('ppl'))!.name).toBe('PPL v2');
  });

  it('when the owner stops sharing, the partner keeps their copy', async () => {
    const cloud = fakeCloud();
    await db.programs.put(plan());
    const code = await shareProgram(cloud.as('a'), 'ppl');
    await use('wife');
    await joinProgram(cloud.as('b'), 'b', code);
    await use('nacho');
    await stopSharing(cloud.as('a'), 'a', 'ppl');
    expect(cloud.docs.has(code)).toBe(false);
    expect((await db.programs.get('ppl'))!.shareCode).toBeUndefined();
    await use('wife');
    await syncShared(cloud.as('b'), 'b');
    const kept = (await db.programs.get('ppl'))!;
    expect(kept.shareCode).toBeUndefined();
    expect(kept.days).toEqual(plan().days);
  });

  it('a wrong code says so', async () => {
    await expect(joinProgram(fakeCloud().as('b'), 'b', 'ABCD-2345')).rejects.toThrow(/Nothing is shared with that code/);
    await expect(joinProgram(fakeCloud().as('b'), 'b', 'ABC')).rejects.toThrow(/8 letters/);
  });

  it('shares a single workout: partner gets it in saved workouts without weights, and later edits follow', async () => {
    const cloud = fakeCloud();
    const set = (weight: number, reps: number) => ({ weight, reps, type: 'working' as const, done: true });
    await db.workouts.put({
      id: 'w1', name: 'Push', startedAt: 1, exercises: [
        { exerciseId: 'bench', repMin: 6, repMax: 10, rest: 120, sets: [{ ...set(40, 10), type: 'warmup' as never }, set(80, 8), set(80, 7)] },
      ],
    } as never);
    const code = await shareWorkout(cloud.as('a'), 'w1');

    await use('wife');
    const r = await joinShared(cloud.as('b'), 'b', code);
    expect(r.kind).toBe('workout');
    const saved = (await db.savedWorkouts.toArray())[0];
    expect(saved.name).toBe('Push');
    expect(saved.exercises[0].sets).toHaveLength(2);
    expect(saved.exercises[0].sets.every((s) => s.weight === null && s.reps === null && !s.done)).toBe(true);
    expect(cloud.docs.get(code)!.members).toEqual(['a', 'b']); // joined, so her edits can go back

    // Nacho adds an exercise mid-workout; sync sends it and her saved copy updates.
    await use('nacho');
    const w = (await db.workouts.get('w1'))!;
    w.exercises.push({ exerciseId: 'dips', repMin: 8, repMax: 12, rest: 90, sets: [set(0, 0)] });
    await db.workouts.put(w);
    await syncShared(cloud.as('a'), 'a');
    await use('wife');
    await syncShared(cloud.as('b'), 'b');
    const after = await db.savedWorkouts.toArray();
    expect(after).toHaveLength(1);
    expect(after[0].exercises.map((e) => e.exerciseId)).toEqual(['bench', 'dips']);

    // A split code is still refused by the split-only join.
    await expect(joinProgram(cloud.as('b'), 'b', code)).rejects.toThrow(/single workout/);
  });

  it('a started shared workout stays linked: swaps and removals sync both ways, logs stay put', async () => {
    const cloud = fakeCloud();
    const done = (weight: number) => ({ weight, reps: 8, type: 'working' as const, done: true });
    const todo = () => ({ weight: null, reps: null, type: 'working' as const, done: false });
    await db.workouts.put({
      id: 'n1', name: 'Push', startedAt: 1, exercises: [
        { exerciseId: 'bench', repMin: 6, repMax: 10, rest: 120, sets: [done(80), todo(), todo()] },
        { exerciseId: 'fly', repMin: 10, repMax: 15, rest: 60, sets: [todo(), todo()] },
        { exerciseId: 'dips', repMin: 8, repMax: 12, rest: 90, sets: [todo(), todo()] },
      ],
    } as never);
    const code = await shareWorkout(cloud.as('a'), 'n1');

    // Wife joins and starts it: her own workout, with her own weight logged on bench.
    await use('wife');
    await joinShared(cloud.as('b'), 'b', code);
    const saved = (await db.savedWorkouts.toArray())[0];
    const hers = { ...structuredClone(saved), id: 'w1', shareCode: undefined, startedAt: 2 };
    hers.exercises[0].sets[0] = done(40);
    await db.workouts.put(hers);
    linkWorkout(hers, code);
    await syncShared(cloud.as('b'), 'b'); // nothing changed in the plan: nothing is sent
    expect(JSON.parse(cloud.docs.get(code)!.program).exercises[0].sets[0].weight).toBeNull();

    // Nacho swaps fly for cable crossover and adds a set to bench.
    await use('nacho');
    const n = (await db.workouts.get('n1'))!;
    n.exercises[1] = { exerciseId: 'crossover', repMin: 10, repMax: 15, rest: 60, sets: [todo(), todo()] };
    n.exercises[0].sets.push(todo());
    await db.workouts.put(n);
    await syncShared(cloud.as('a'), 'a');

    await use('wife');
    await syncShared(cloud.as('b'), 'b');
    let w = (await db.workouts.get('w1'))!;
    expect(w.exercises.map((e) => e.exerciseId)).toEqual(['bench', 'crossover', 'dips']);
    expect(w.exercises[0].sets).toHaveLength(4);
    expect(w.exercises[0].sets[0].weight).toBe(40); // her log is untouched

    // She removes dips; Nacho's workout loses it too (he hadn't done any sets on it), his bench log stays.
    w.exercises.splice(2, 1);
    await db.workouts.put(w);
    await syncShared(cloud.as('b'), 'b');
    await use('nacho');
    await syncShared(cloud.as('a'), 'a');
    const mine = (await db.workouts.get('n1'))!;
    expect(mine.exercises.map((e) => e.exerciseId)).toEqual(['bench', 'crossover']);
    expect(mine.exercises[0].sets[0].weight).toBe(80);

    // Nothing bounces back: another sync on each side sends nothing new.
    const v = cloud.docs.get(code)!.version;
    await syncShared(cloud.as('a'), 'a');
    await use('wife');
    await syncShared(cloud.as('b'), 'b');
    expect(cloud.docs.get(code)!.version).toBe(v);
    w = (await db.workouts.get('w1'))!;
    expect(w.exercises.map((e) => e.exerciseId)).toEqual(['bench', 'crossover']);
  });

  it('partners doing the same shared split day get each other\'s changes, and keep their own extras and logs', async () => {
    const cloud = fakeCloud();
    const done = (weight: number) => ({ weight, reps: 8, type: 'working' as const, done: true });
    const todo = () => ({ weight: null, reps: null, type: 'working' as const, done: false });
    const ex = (exerciseId: string, sets: ReturnType<typeof todo>[]) => ({ exerciseId, repMin: 8, repMax: 12, rest: 90, sets });
    await db.programs.put(plan());
    const code = await shareProgram(cloud.as('a'), 'ppl');
    await use('wife');
    await joinProgram(cloud.as('b'), 'b', code);
    await use('nacho');

    // Both start Push today. Each phone built it its own way: she has a core finisher, he doesn't.
    const today = Date.now();
    await db.workouts.put({ id: 'n1', name: 'Push', programId: 'ppl', dayId: 'd1', startedAt: today, exercises: [ex('bench', [done(80), todo(), todo()]), ex('fly', [todo(), todo()])] } as never);
    await syncShared(cloud.as('a'), 'a');
    await use('wife');
    await db.workouts.put({ id: 'w1', name: 'Push', programId: 'ppl', dayId: 'd1', startedAt: today + 1000, exercises: [ex('bench', [done(40), todo(), todo()]), ex('fly', [todo(), todo()]), ex('plank', [todo()])] } as never);
    await syncShared(cloud.as('b'), 'b');
    expect((await db.workouts.get('w1'))!.exercises.map((e) => e.exerciseId)).toEqual(['bench', 'fly', 'plank']);

    // Nacho swaps fly for crossover mid-workout and adds a bench set.
    await use('nacho');
    const n = (await db.workouts.get('n1'))!;
    n.exercises[1] = ex('crossover', [todo(), todo()]);
    n.exercises[0].sets.push(todo());
    await db.workouts.put(n);
    await syncShared(cloud.as('a'), 'a');

    await use('wife');
    await syncShared(cloud.as('b'), 'b');
    const w = (await db.workouts.get('w1'))!;
    expect(w.exercises.map((e) => e.exerciseId)).toEqual(['bench', 'crossover', 'plank']);
    expect(w.exercises[0].sets).toHaveLength(4);
    expect(w.exercises[0].sets[0].weight).toBe(40);

    // She drops her plank: a removal goes over, but he never had it, so nothing else changes for him.
    w.exercises.splice(2, 1);
    w.exercises.push(ex('dips', [todo(), todo()]));
    await db.workouts.put(w);
    await syncShared(cloud.as('b'), 'b');
    await use('nacho');
    await syncShared(cloud.as('a'), 'a');
    const mine = (await db.workouts.get('n1'))!;
    expect(mine.exercises.map((e) => e.exerciseId)).toEqual(['bench', 'crossover', 'dips']);
    expect(mine.exercises[0].sets[0].weight).toBe(80);

    // Nothing bounces back.
    const v = cloud.docs.get(Object.keys(Object.fromEntries(cloud.docs)).find((k) => k.includes('-d1-'))!)!.version;
    await syncShared(cloud.as('a'), 'a');
    await use('wife');
    await syncShared(cloud.as('b'), 'b');
    expect([...cloud.docs.values()].find((d) => d.kind === 'live')!.version).toBe(v);
  });
});
