/**
 * Partners on a shared split doing the same day on the same date train "together": a swap, an added or
 * removed exercise, or a change in set count on one phone shows up in the other's workout in progress.
 *
 * Only the changes travel, never the whole list, because each phone builds the day a little differently
 * (session size, core finisher, catch-up extras, deload, auto supersets). The cloud document holds a log
 * of changes; each phone sends its own and applies the ones it hasn't seen. Logged sets never travel.
 */
import type { LoggedExercise, Workout } from '../types';

/** One change to a workout's exercises. `ex` is a template: sets without weights or reps. */
export type LiveOp =
  | { op: 'swap'; from: string; ex: LoggedExercise; by: string }
  | { op: 'remove'; id: string; by: string }
  | { op: 'add'; ex: LoggedExercise; after: string | null; by: string }
  | { op: 'sets'; id: string; n: number; by: string };

export type LiveLog = { live: true; ops: LiveOp[] };

/** What a workout's exercises look like for comparing: ids, working sets, reps; no weights. */
export function plain(w: Pick<Workout, 'exercises'>): LoggedExercise[] {
  return w.exercises.map((e) => ({
    exerciseId: e.exerciseId, repMin: e.repMin, repMax: e.repMax, rest: e.rest,
    ...(e.mode ? { mode: e.mode } : {}),
    ...(e.perSide ? { perSide: true } : {}),
    sets: e.sets.filter((s) => s.type !== 'warmup').map((s) => ({ weight: null, reps: null, type: s.type, done: false })),
  }));
}

/** The changes that turn list a into list b. An exercise taken out and another put in count as a swap. */
export function diffOps(a: LoggedExercise[], b: LoggedExercise[], by: string): LiveOp[] {
  const inA = new Set(a.map((e) => e.exerciseId));
  const inB = new Set(b.map((e) => e.exerciseId));
  const removed = a.filter((e) => !inB.has(e.exerciseId));
  const added = b.filter((e) => !inA.has(e.exerciseId));
  const ops: LiveOp[] = [];
  const pairs = Math.min(removed.length, added.length);
  for (let i = 0; i < pairs; i++) ops.push({ op: 'swap', from: removed[i].exerciseId, ex: added[i], by });
  for (const e of removed.slice(pairs)) ops.push({ op: 'remove', id: e.exerciseId, by });
  for (const e of added.slice(pairs)) {
    const i = b.indexOf(e);
    ops.push({ op: 'add', ex: e, after: i > 0 ? b[i - 1].exerciseId : null, by });
  }
  for (const e of b) {
    const before = a.find((x) => x.exerciseId === e.exerciseId);
    if (before && before.sets.length !== e.sets.length) ops.push({ op: 'sets', id: e.exerciseId, n: e.sets.length, by });
  }
  return ops;
}

const work = (e: LoggedExercise) => e.sets.filter((s) => s.type !== 'warmup');
const fresh = (t: LoggedExercise): LoggedExercise => structuredClone({ ...t, sets: t.sets.map((s) => ({ ...s, weight: null, reps: null, done: false })) });

/** Sets an exercise's working-set count, adding empty sets or dropping untouched ones from the end. */
function setCount(e: LoggedExercise, n: number): LoggedExercise {
  const warm = e.sets.filter((s) => s.type === 'warmup');
  const sets = [...work(e)];
  while (sets.length < n) {
    const last = sets[sets.length - 1];
    sets.push({ weight: last?.weight ?? null, reps: null, type: 'working', done: false, ...(last?.target ? { target: last.target } : {}) });
  }
  for (let i = sets.length - 1; i >= 0 && sets.length > n; i--) if (!sets[i].done) sets.splice(i, 1);
  return { ...e, sets: [...warm, ...sets] };
}

/** Applies a partner's changes to the workout on this phone, keeping everything already logged here. */
export function applyOps(w: Workout, ops: LiveOp[]): Workout {
  let list = [...w.exercises];
  const at = (id: string) => list.findIndex((e) => e.exerciseId === id);
  for (const o of ops) {
    if (o.op === 'swap') {
      const i = at(o.from);
      if (at(o.ex.exerciseId) >= 0) continue;
      const next = fresh(o.ex);
      if (i < 0) { list.push(next); continue; }
      const old = list[i];
      if (old.supersetWithNext) next.supersetWithNext = true;
      // Sets already done here stay: the new exercise goes after it instead.
      if (old.sets.some((s) => s.done)) list.splice(i + 1, 0, next);
      else list[i] = next;
    } else if (o.op === 'remove') {
      const i = at(o.id);
      if (i < 0 || list[i].sets.some((s) => s.done)) continue;
      // A superset that loses its last member stops linking into the next exercise.
      if (!list[i].supersetWithNext && i > 0 && list[i - 1].supersetWithNext) list[i - 1] = unlinked(list[i - 1]);
      list = list.filter((_, j) => j !== i);
    } else if (o.op === 'add') {
      if (at(o.ex.exerciseId) >= 0) continue;
      const i = o.after ? at(o.after) : -1;
      const next = fresh(o.ex);
      delete next.supersetWithNext;
      if (o.after && i >= 0) list.splice(i + 1, 0, next);
      else if (!o.after) list.unshift(next);
      else list.push(next);
    } else if (o.op === 'sets') {
      const i = at(o.id);
      if (i >= 0) list[i] = setCount(list[i], o.n);
    }
  }
  if (list.length && list[list.length - 1].supersetWithNext) list[list.length - 1] = unlinked(list[list.length - 1]);
  return { ...w, exercises: list };
}

function unlinked(e: LoggedExercise): LoggedExercise {
  const { supersetWithNext: _, ...rest } = e;
  return rest;
}

/** The cloud document's id for a shared split's day on a date: both phones work it out the same way. */
export function liveCode(splitCode: string, dayId: string, startedAt: number): string {
  const d = new Date(startedAt);
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `${splitCode}-${dayId}-${date}`.replace(/[^A-Za-z0-9_-]/g, '_');
}

export const parseLog = (s: string): LiveLog | null => {
  try {
    const v = JSON.parse(s) as LiveLog;
    return v && v.live === true && Array.isArray(v.ops) ? v : null;
  } catch {
    return null;
  }
};
