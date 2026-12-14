import { linkWorkout } from '../sync/share';
import { db, getProgramState, getSettings, uid } from '../db';
import type { Day, Exercise, ExerciseNote, LoggedExercise, LoggedSet, LogMode, PlannedExercise, Program, ProgramState, SchemeKind, Settings, Workout } from '../types';
import { suggest } from './progression';
import { advance, completeDay, emptyLift, GZCL_STAGES, liftKey, prescribe } from './schemes';
import { countedSets, LOWER_BODY } from './stats';
import { applyCatchUp, lastSimilar, missedTargets, type CatchUpExercise } from './catchUp';
import { hasGear } from './equipment';
import { applyRotations, rotationsFor } from './rotation';
import { deloadActive, deloadExercise } from './deload';
import { startingWeight } from './startWeight';
import { wantsWarmup, warmupSets } from './warmup';
import { fitDay, sessionSize } from './generator';
import { pairSupersets } from './supersets';
import { effectiveEnd } from './summary';

/** Previous sessions of one exercise, most recent first. */
export function historyFor(exerciseId: string, finished: Workout[], excludeId?: string): LoggedExercise[] {
  const out: LoggedExercise[] = [];
  const sorted = [...finished].sort((a, b) => b.startedAt - a.startedAt);
  for (const w of sorted) {
    if (w.id === excludeId || !w.finishedAt) continue;
    for (const e of w.exercises) if (e.exerciseId === exerciseId) out.push(e);
  }
  return out;
}

export function incrementFor(ex: Exercise | undefined, s: Settings): number {
  const lower = ex?.primaryMuscles.some((m) => LOWER_BODY.has(m));
  return lower ? s.lowerIncrement : s.upperIncrement;
}

export function suggestionFor(
  le: Pick<LoggedExercise, 'exerciseId' | 'repMin' | 'repMax'>,
  finished: Workout[],
  byId: Map<string, Exercise>,
  settings: Settings,
  excludeId?: string,
) {
  const history = historyFor(le.exerciseId, finished, excludeId);
  const ex = byId.get(le.exerciseId);
  return suggest(
    history,
    le.repMin,
    le.repMax,
    incrementFor(ex, settings),
    settings.units,
    history.length ? null : startingWeight(ex, settings, le.repMin, le.repMax),
  );
}

const blankSet = (weight: number | null = null): LoggedSet => ({ weight, reps: null, type: 'working', done: false });

/** Holds, cardio and stretches are logged in seconds unless the user chose otherwise for that exercise. */
export function defaultMode(ex: Exercise | undefined, pref?: LogMode): LogMode {
  if (pref) return pref;
  if (!ex) return 'reps';
  if (ex.category === 'cardio' || ex.category === 'stretching') return 'time';
  return /\bplank\b|\bhold\b|wall sit|dead hang/i.test(ex.name) ? 'time' : 'reps';
}

const SIDED = /\b(single|one)[- ](arm|leg|side)|\balternat|\blunges?\b|split squat|step[- ]?ups?\b|pistol|side plank|side bridge|cossack|curtsy|suitcase/i;

/** Single-arm and single-leg work is logged per side unless the user chose otherwise for that exercise. */
export function defaultPerSide(ex: Exercise | undefined, pref?: boolean): boolean {
  if (pref !== undefined) return pref;
  return !!ex && SIDED.test(ex.name);
}

/** Marks an exercise as logged per side when that's its usual way. */
export function withSide(le: LoggedExercise, ex: Exercise | undefined, pref?: boolean): LoggedExercise {
  return defaultPerSide(ex, pref) ? { ...le, perSide: true } : le;
}

export function newLoggedExercise(
  exerciseId: string,
  sets: number,
  repMin: number,
  repMax: number,
  rest: number,
  finished: Workout[],
  byId: Map<string, Exercise>,
  settings: Settings,
  mode: LogMode = 'reps',
): LoggedExercise {
  const n = Math.max(1, sets);
  if (mode === 'time') {
    // Seconds, not reps: a rep range like 8–12 makes no sense for a hold.
    const timed = repMax >= 20 ? { repMin, repMax } : { repMin: 30, repMax: 60 };
    const weight = lastTopWeight(exerciseId, finished);
    return { exerciseId, ...timed, rest, mode, sets: Array.from({ length: n }, () => blankSet(weight)) };
  }
  const s = suggestionFor({ exerciseId, repMin, repMax }, finished, byId, settings);
  return {
    exerciseId, repMin, repMax, rest,
    sets: Array.from({ length: n }, () => blankSet(s.weight)),
  };
}

/** Last top working weight logged for an exercise, used when a program lift has no starting weight yet. */
export function lastTopWeight(exerciseId: string, finished: Workout[]): number | null {
  const last = historyFor(exerciseId, finished)[0];
  if (!last) return null;
  const top = Math.max(0, ...countedSets(last.sets).map((s) => s.weight));
  return top > 0 ? top : null;
}

function schemeExercise(
  p: PlannedExercise & { scheme: SchemeKind },
  state: ProgramState,
  finished: Workout[],
  byId: Map<string, Exercise>,
  settings: Settings,
): LoggedExercise {
  const lift = state.lifts[liftKey(p.scheme, p.exerciseId)];
  const fallback = p.scheme === '531'
    ? null
    : lastTopWeight(p.exerciseId, finished) ?? startingWeight(byId.get(p.exerciseId), settings, p.repMin, p.repMax);
  const rx = prescribe(
    p,
    lift?.weight == null && fallback != null ? { ...(lift ?? emptyLift()), weight: fallback } : lift,
    state.week,
    incrementFor(byId.get(p.exerciseId), settings),
    settings.units,
  );
  return {
    exerciseId: p.exerciseId,
    repMin: Math.min(...rx.sets.map((x) => x.target)),
    repMax: Math.max(...rx.sets.map((x) => x.target)),
    rest: p.rest,
    scheme: p.scheme,
    note: rx.note,
    sets: rx.sets.map((x) => ({ weight: x.weight, reps: null, type: 'working', done: false, target: x.target, amrap: x.amrap })),
  };
}

async function allFinished() {
  return (await db.workouts.toArray()).filter((w) => w.finishedAt);
}

export type StartOptions = {
  program?: Program;
  day?: Day;
  copyOf?: Workout;
  /** generated: a one-off day built from history, which already handles rotation and missed areas. */
  generated?: boolean;
  notes?: Map<string, string>;
  /** Build a shared split's day the way this phone would for a split of its own (fill-ins, finisher, catch-up). */
  asIfOwn?: boolean;
};

/** A workout ready to start, plus the program to save if exercises were rotated. Writes nothing. */
export type BuiltWorkout = { workout: Workout; rotatedProgram?: Program; shareCode?: string };

export async function startWorkout(opts: StartOptions, byId: Map<string, Exercise>): Promise<string> {
  const existing = (await db.workouts.toArray()).find((w) => !w.finishedAt);
  if (existing) return existing.id;
  return beginWorkout(await buildWorkout(opts, byId));
}

/** Starts a workout built (and maybe edited) beforehand. Does nothing if one is already going. */
export async function beginWorkout(built: BuiltWorkout): Promise<string> {
  const existing = (await db.workouts.toArray()).find((w) => !w.finishedAt);
  if (existing) return existing.id;
  if (built.rotatedProgram) await db.programs.put(built.rotatedProgram);
  const w = { ...built.workout, startedAt: Date.now() };
  await db.workouts.put(w);
  // Started from a partner's shared workout: stay linked so changes either of you make reach the other.
  if (built.shareCode) linkWorkout(w, built.shareCode);
  return w.id;
}

/** Builds the workout startWorkout would start, so it can be looked at and changed first. */
export async function buildWorkout(opts: StartOptions, byId: Map<string, Exercise>): Promise<BuiltWorkout> {
  let rotatedProgram: Program | undefined;
  const settings = await getSettings();
  const finished = await allFinished();
  const notes = new Map<string, ExerciseNote>((await db.exerciseNotes.toArray()).map((n) => [n.exerciseId, n]));
  const modeFor = (id: string, fallback?: LogMode) => notes.get(id)?.mode ?? fallback ?? defaultMode(byId.get(id));
  let exercises: LoggedExercise[] = [];
  let name = 'Workout';
  if (opts.day) {
    name = opts.day.name;
    const state = opts.program ? await getProgramState(opts.program.id) : undefined;
    const available = (id: string) => byId.has(id) && hasGear(byId.get(id), settings.missingEquipment);
    // Accessories done for about 5 weeks straight get swapped for one hitting the same area, in the program too.
    let day = opts.day;
    let addedNote = new Set<string>();
    const rotations = settings.rotate === false || opts.generated ? [] : rotationsFor(day, finished, Date.now(), available);
    if (rotations.length) {
      day = applyRotations(day, rotations);
      if (opts.program) {
        rotatedProgram = { ...opts.program, days: opts.program.days.map((d) => (d.id === day.id ? day : d)) };
      }
    }
    // A split shared with a partner is the same workout on both phones: nothing is trimmed, filled or added per phone.
    const shared = !!opts.program?.shareCode && !opts.asIfOwn;
    // Fit the day to the session size the user picked, and add the core finisher if they want it.
    if (!opts.generated && !shared) {
      const fitted = fitDay(day, { size: sessionSize(settings), finisher: !!settings.coreFinisher, available, finished });
      addedNote = new Set(fitted.exercises.filter((e) => e.added).map((e) => e.exerciseId));
      day = fitted;
    }
    const rotatedNote = new Map(rotations.map((r) => [r.to.id,
      `New for the next few weeks: replaces ${byId.get(r.from)?.name ?? r.from} after 5 weeks, same muscle area`]));
    // If the last workout of this kind missed part of a muscle, do that part first (or add it) today.
    const last = settings.catchUp === false || opts.generated || shared ? undefined : lastSimilar(day.exercises, finished);
    const caughtUp: CatchUpExercise[] = last
      ? applyCatchUp(day.exercises, missedTargets(day.exercises, last), last.name, available)
      : day.exercises;
    // Accessories go in supersets; heavy lifts stay straight sets. Built-in programs keep their own layout.
    const planned = settings.autoSupersets !== false && !opts.program?.builtIn ? pairSupersets(caughtUp) : caughtUp;
    exercises = planned.map((p) => {
      const le = p.scheme && state
        ? schemeExercise(p as PlannedExercise & { scheme: SchemeKind }, state, finished, byId, settings)
        : newLoggedExercise(p.exerciseId, p.sets, p.repMin, p.repMax, p.rest, finished, byId, settings, p.mode ?? modeFor(p.exerciseId));
      const focus = [opts.notes?.get(p.exerciseId), rotatedNote.get(p.exerciseId), p.catchUpNote, addedNote.has(p.exerciseId) ? 'Added to fill your session' : undefined].filter(Boolean).join(' · ');
      const out = p.supersetWithNext ? { ...le, supersetWithNext: true } : le;
      return focus ? { ...out, focus } : out;
    });
  } else if (opts.copyOf) {
    name = opts.copyOf.name;
    exercises = opts.copyOf.exercises.map((e) => ({
      ...newLoggedExercise(
        e.exerciseId,
        e.sets.filter((s) => s.type !== 'warmup').length || 1,
        e.repMin, e.repMax, e.rest, finished, byId, settings, modeFor(e.exerciseId, e.mode),
      ),
      ...(e.supersetWithNext ? { supersetWithNext: true } : {}),
    }));
  }
  if (deloadActive(settings) && (opts.day || opts.copyOf)) {
    exercises = exercises.map((e) => {
      const d = deloadExercise(e, incrementFor(byId.get(e.exerciseId), settings), settings.units);
      return d.deload ? { ...d, focus: ['Deload week: half the sets, about 10% lighter', e.focus].filter(Boolean).join(' · ') } : d;
    });
  }
  exercises = exercises.map((e) => withSide(e, byId.get(e.exerciseId), notes.get(e.exerciseId)?.perSide));
  if (settings.warmups !== false) exercises = exercises.map((e, i) => withWarmups(e, byId.get(e.exerciseId), i === 0, settings));
  const w: Workout = {
    id: uid(),
    name,
    programId: opts.program?.id ?? opts.copyOf?.programId,
    dayId: opts.day?.id ?? opts.copyOf?.dayId,
    startedAt: Date.now(),
    exercises,
  };
  return { workout: w, rotatedProgram, shareCode: opts.copyOf?.shareCode };
}

/** Marks the workout finished and advances the active program to its next day. */
export async function finishWorkout(w: Workout) {
  // Drop sets that were never touched.
  const exercises = w.exercises
    .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) }))
    .filter((e) => e.sets.length > 0);
  // Left open long after the last set (the phone slept, Finish tapped next day): end it at the last set.
  const finishedAt = effectiveEnd({ ...w, exercises }, Date.now())!;
  await db.workouts.put({ ...w, exercises, finishedAt });
  const settings = await getSettings();
  if (w.programId && w.dayId) await advanceProgram(w.programId, w.dayId, exercises, settings);
  if (w.programId && w.programId === settings.activeProgramId && w.dayId) {
    const program = await db.programs.get(w.programId);
    const idx = program?.days.findIndex((d) => d.id === w.dayId) ?? -1;
    if (program && idx >= 0) {
      await db.settings.put({ ...settings, nextDayIndex: (idx + 1) % program.days.length });
    }
  }
}

async function advanceProgram(programId: string, dayId: string, logged: LoggedExercise[], settings: Settings) {
  const program = await db.programs.get(programId);
  const day = program?.days.find((d) => d.id === dayId);
  if (!program || !day || !day.exercises.some((e) => e.scheme)) return;
  const { loadLibrary } = await import('../exercises');
  const library = await loadLibrary().catch(() => []);
  const custom = await db.customExercises.toArray();
  const byId = new Map([...library, ...custom].map((e) => [e.id, e]));
  const inc = (exerciseId: string) => incrementFor(byId.get(exerciseId), settings);

  let state = await getProgramState(programId);
  const lifts = { ...state.lifts };
  for (const p of day.exercises) {
    if (!p.scheme) continue;
    const le = logged.find((e) => e.exerciseId === p.exerciseId && e.scheme === p.scheme);
    if (!le) continue;
    const key = liftKey(p.scheme, p.exerciseId);
    const stages = p.scheme in GZCL_STAGES ? GZCL_STAGES[p.scheme as keyof typeof GZCL_STAGES] : null;
    const expected = stages ? stages[Math.min(lifts[key]?.stage ?? 0, stages.length - 1)][0] : p.sets;
    lifts[key] = advance(p.scheme, lifts[key], le, expected, inc(p.exerciseId), settings.units);
  }
  state = { ...state, lifts };
  if (day.exercises.some((e) => e.scheme === '531')) {
    state = completeDay(state, dayId, program.days.map((d) => d.id), inc, settings.units);
  }
  await db.programState.put(state);
}

/** Prepends warm-up sets based on the first working set's weight (no-op if one is already there). */
export function withWarmups(le: LoggedExercise, ex: Exercise | undefined, isFirst: boolean, settings: Settings): LoggedExercise {
  if (le.mode === 'time' || !wantsWarmup(ex, isFirst) || le.sets.some((s) => s.type === 'warmup')) return le;
  const work = le.sets.find((s) => s.type !== 'warmup')?.weight ?? null;
  const warm = warmupSets(work, ex!.equipment, settings.units);
  return warm.length ? { ...le, sets: [...warm, ...le.sets] } : le;
}
