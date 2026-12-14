/**
 * Puts changes made to one session of a split day (in the plan preview or during the workout) into the
 * split itself, so the split screen, the next round and a partner the split is shared with all get them.
 * Changes made there are otherwise for that one session and this phone only.
 */
import { db } from '../db';
import type { Day, Exercise, LoggedExercise, PlannedExercise, Program, Settings, Workout } from '../types';
import { hasGear } from './equipment';
import { finisherStart, fitDay, sessionSize } from './generator';
import { workSets } from './planEdit';

export type DayOptions = {
  /** Auto supersets pair exercises again at every start, so the day doesn't need to store them. */
  autoSupersets: boolean;
  /** The core finisher is picked fresh each time unless the day has its own. */
  coreFinisher: boolean;
  /** Exercises of the day that today's session size left out: they stay in the split. */
  trimmed?: string[];
  /**
   * Keep what the app added by itself today (fill-ins, catch-up additions, the core finisher) too. Used when
   * sharing: a partner's phone only gets the split, so what you see today has to be in it for them to get it.
   */
  keepAuto?: boolean;
};

/** Things the app adds by itself when a day starts; they are picked again next time, so they don't go in the split. */
function autoAdded(e: LoggedExercise, inDay: boolean) {
  if (inDay || !e.focus) return false;
  return e.focus.includes('Added to fill your session') || e.focus.includes('Added: ');
}

/** The day as the edited workout has it: its exercises, set counts, reps and rests, without weights or warm-ups. */
export function dayFromWorkout(day: Day, w: Workout, o: DayOptions): Day {
  const original = new Map(day.exercises.map((p) => [p.exerciseId, p]));
  let list = o.keepAuto ? w.exercises : w.exercises.filter((e) => !autoAdded(e, original.has(e.exerciseId)));
  // The day had no finisher of its own, so the one on today's workout was picked for today only.
  if (!o.keepAuto && o.coreFinisher && finisherStart(day.exercises) === day.exercises.length) {
    const tail = finisherStart(list.map((e) => ({ exerciseId: e.exerciseId, sets: 0, repMin: 0, repMax: 0, rest: 0 })));
    if (tail > 0) list = list.slice(0, tail);
  }
  const exercises: PlannedExercise[] = list.map((e) => {
    const was = original.get(e.exerciseId);
    // Program schemes (5/3/1, GZCLP) set their own sets and reps each session: keep the plan's.
    if (e.scheme && was) return { ...was, rest: e.rest };
    const p: PlannedExercise = {
      exerciseId: e.exerciseId,
      // A deload week halves the sets for that week only.
      sets: e.deload && was ? was.sets : Math.max(1, workSets(e)),
      repMin: e.repMin,
      repMax: e.repMax,
      // Auto supersets lengthen a partner's rest for that session; the plan keeps its own.
      rest: was && o.autoSupersets ? was.rest : e.rest,
    };
    if (was?.scheme && !e.scheme) delete p.scheme;
    if (was?.mode) p.mode = was.mode;
    else if (!was && e.mode === 'time') p.mode = 'time';
    if (!o.autoSupersets && e.supersetWithNext) p.supersetWithNext = true;
    return p;
  });
  const have = new Set(exercises.map((p) => p.exerciseId));
  for (const id of o.trimmed ?? []) {
    const was = original.get(id);
    if (was && !have.has(id)) exercises.push({ ...was });
  }
  if (exercises.length) delete exercises[exercises.length - 1].supersetWithNext;
  return { ...day, exercises };
}

/** The split with one day replaced by the edited workout's version of it. */
export function programWithDay(p: Program, dayId: string, w: Workout, o: DayOptions): Program {
  return { ...p, days: p.days.map((d) => (d.id === dayId ? dayFromWorkout(d, w, o) : d)) };
}

/** What a day trains, ignoring order and rests (auto supersets change both at every start). */
const key = (d: Day) => d.exercises.map((p) => `${p.exerciseId}:${p.sets}:${p.repMin}-${p.repMax}`).sort().join('|');

/** True when the workout swaps, adds or drops exercises, or changes sets or reps, compared with the day in the split. */
export function differsFromDay(day: Day, w: Workout, o: DayOptions): boolean {
  return key(dayFromWorkout(day, w, o)) !== key(day);
}

/** The options above from the person's settings: what the app adds or leaves out at every start. */
export function dayOptions(
  day: Day,
  s: Pick<Settings, 'autoSupersets' | 'coreFinisher' | 'sessionSize' | 'sessionExercises' | 'sessionMinutes' | 'missingEquipment'>,
  byId: Map<string, Exercise>,
  builtIn?: boolean,
  keepAuto?: boolean,
): DayOptions {
  const available = (id: string) => byId.has(id) && hasGear(byId.get(id), s.missingEquipment);
  const fitted = fitDay(day, { size: sessionSize(s), finisher: false, available });
  const kept = new Set(fitted.exercises.map((e) => e.exerciseId));
  return {
    autoSupersets: s.autoSupersets !== false && !builtIn,
    coreFinisher: !!s.coreFinisher,
    trimmed: day.exercises.map((e) => e.exerciseId).filter((id) => !kept.has(id)),
    ...(keepAuto ? { keepAuto: true } : {}),
  };
}

/** Writes the workout's version of the day into the split. Returns false if the split or day is gone. */
export async function saveDayToSplit(programId: string, dayId: string, w: Workout, s: Settings, byId: Map<string, Exercise>, keepAuto = false): Promise<boolean> {
  const p = await db.programs.get(programId);
  const day = p?.days.find((d) => d.id === dayId);
  if (!p || !day || p.builtIn) return false;
  await db.programs.put(programWithDay(p, dayId, w, dayOptions(day, s, byId, p.builtIn, keepAuto)));
  return true;
}
