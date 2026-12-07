import type { Day, Exercise, Program, Workout } from '../types';
import { coverDay, covers } from './generator';
import { subAreas } from './subAreas';
import { MOVE_BY_ID, TARGETS, type Target } from './targets';

export interface SplitCatchUp {
  /** Muscle parts no exercise in this round of the split trained, most important first. Empty when it missed nothing. */
  missed: Target[];
  /** A short workout that covers them; undefined when the round missed nothing. */
  day?: Day;
}

/** How long a finished round's catch-up stays on offer while the next round is under way. */
export const CATCH_UP_DAYS = 7;

/** The id a split's catch-up workout is saved under, so it isn't offered twice for the same round. */
export const catchUpDayId = (programId: string) => `${programId}-catchup`;

/**
 * The latest finished round of a split: every day of it done at least once, in any order, since the
 * previous round. `end` is when its last workout started and `start` when the round's own run of days
 * began (the latest time each day was done, earliest of those). `fresh` while no split day has been
 * started since. Undefined before the first round is finished.
 */
export function lastRound(program: Pick<Program, 'id' | 'days'>, finished: Workout[]): { start: number; end: number; fresh: boolean } | undefined {
  const ids = new Set(program.days.map((d) => d.id));
  const split = finished.filter((w) => w.finishedAt && w.programId === program.id && w.dayId && ids.has(w.dayId))
    .sort((a, b) => a.startedAt - b.startedAt);
  let seen = new Map<string, number>();
  let round: { start: number; end: number } | undefined;
  for (const w of split) {
    seen.set(w.dayId!, w.startedAt);
    if (seen.size === ids.size) {
      round = { start: Math.min(...seen.values()), end: w.startedAt };
      seen = new Map();
    }
  }
  const latest = split[split.length - 1];
  return round && latest ? { ...round, fresh: round.end === latest.startedAt } : undefined;
}

/**
 * Once a round of a split is done (each day once, in any order): the muscle parts nothing in that round
 * trained (lats, traps, forearms, side delts, biceps long head, soleus, ...) and an optional workout for
 * them. Counts everything logged since the round started, split days or not. The offer stays while the
 * next round is under way (you may start it before seeing the offer), until the catch-up is done, the next
 * round finishes, or CATCH_UP_DAYS pass. When the round missed nothing it says so ({ missed: [] }), but
 * only until the next split day starts. Undefined when there is nothing to say.
 */
export function splitCatchUp(
  program: Pick<Program, 'id' | 'days'>,
  finished: Workout[] | undefined,
  byId: Map<string, Exercise>,
  o: { minutes: number; available?: (exerciseId: string) => boolean; now?: number },
): SplitCatchUp | undefined {
  if (!finished || program.days.length < 2) return undefined;
  const round = lastRound(program, finished);
  if (!round) return undefined;
  if (!round.fresh && (o.now ?? Date.now()) - round.end > CATCH_UP_DAYS * 864e5) return undefined;
  const done = finished.filter((w) => w.finishedAt);
  if (done.some((w) => w.programId === program.id && w.dayId === catchUpDayId(program.id) && w.startedAt > round.end)) return undefined;
  const start = round.start;
  const trained = new Set<Target>();
  for (const w of done) {
    if (w.startedAt < start) continue;
    for (const e of w.exercises) {
      if (!e.sets.some((x) => x.done && x.type !== 'warmup')) continue;
      const hits = subAreas(byId.get(e.exerciseId));
      for (const t of Object.keys(hits) as Target[]) if (covers({ hits }, t)) trained.add(t);
    }
  }
  const skipped = (Object.keys(TARGETS) as Target[]).filter((t) => !trained.has(t))
    .sort((a, b) => TARGETS[b].priority - TARGETS[a].priority);
  const nothing = round.fresh ? { missed: [] } : undefined;
  if (!skipped.length) return nothing;
  const day = coverDay(skipped, { id: catchUpDayId(program.id), name: 'Catch-up', minutes: o.minutes, available: o.available });
  const covered = skipped.filter((t) => day.exercises.some((e) => covers(MOVE_BY_ID.get(e.exerciseId) ?? { hits: {} }, t)));
  return covered.length && day.exercises.length ? { missed: covered, day } : nothing;
}
