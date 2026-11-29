import type { PlannedExercise } from '../types';
import { MOVE_BY_ID, TARGETS, type Group, type Move, similarity } from './targets';
import { isFinisherMove } from './generator';

/** Opposing muscles: one rests while the other works, so pairing them costs no strength. */
const ANTAGONISTS: [Group, Group][] = [
  ['biceps', 'triceps'], ['chest', 'back'], ['chest', 'rearDelts'], ['delts', 'rearDelts'],
  ['quads', 'hams'], ['quads', 'glutes'], ['delts', 'back'],
];
const opposed = (a: Group, b: Group) => ANTAGONISTS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

function mainGroup(mv: Move): Group {
  let best: Group = 'core';
  let w = -1;
  for (const [t, v] of Object.entries(mv.hits) as [keyof typeof TARGETS, number][]) {
    if (v > w) { w = v; best = TARGETS[t].group; }
  }
  return best;
}

/**
 * Only isolation accessories go into supersets: heavy compound lifts, 5/3/1-style schemes, timed holds
 * and the core finisher stay as straight sets.
 */
function pairable(e: PlannedExercise): Move | undefined {
  const mv = MOVE_BY_ID.get(e.exerciseId);
  if (!mv || mv.compound || isFinisherMove(mv) || e.scheme || e.mode === 'time') return undefined;
  return mv;
}

/** How well two accessories work back to back: 0 = don't pair them. */
function fit(a: Move, ea: PlannedExercise, b: Move, eb: PlannedExercise): number {
  const ga = mainGroup(a), gb = mainGroup(b);
  if (ga === gb || similarity(a, b) > 0.35) return 0;
  return (opposed(ga, gb) ? 2 : 1) + (ea.sets === eb.sets ? 0.3 : 0);
}

/**
 * Pairs a planned day's isolation accessories into supersets, opposing muscles first (curls with
 * pushdowns, flyes with rows), and moves each partner up next to the first one. The partner's rest,
 * taken after each round, is the longer of the two. Any supersets already in the list are redone.
 */
export function pairSupersets<T extends PlannedExercise>(list: T[]): T[] {
  const items = list.map((e) => { const { supersetWithNext: _, ...rest } = e; return rest as T; });
  const partner = new Map<number, number>();
  const taken = new Set<number>();
  // Opposing pairs first across the whole day, then any two that don't share muscles.
  for (const min of [2, 1]) {
    for (let i = 0; i < items.length; i++) {
      if (taken.has(i)) continue;
      const a = pairable(items[i]);
      if (!a) continue;
      let best = -1, bestFit = 0;
      for (let j = i + 1; j < items.length; j++) {
        if (taken.has(j)) continue;
        const b = pairable(items[j]);
        const f = b ? fit(a, items[i], b, items[j]) : 0;
        if (f >= min && f > bestFit) { best = j; bestFit = f; }
      }
      if (best < 0) continue;
      partner.set(i, best);
      taken.add(i).add(best);
    }
  }
  const out: T[] = [];
  items.forEach((e, i) => {
    const j = partner.get(i);
    if (j !== undefined) {
      const b = items[j];
      out.push({ ...e, supersetWithNext: true }, { ...b, rest: Math.max(e.rest, b.rest) });
    } else if (![...partner.values()].includes(i)) out.push(e);
  });
  return out;
}
