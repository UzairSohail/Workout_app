import type { Exercise } from '../types';
import { MOVE_BY_ID, type Target } from './targets';

/**
 * Muscle filter: pick a body area first, then one of its parts (Legs > Quads, Chest > Upper chest).
 * A filter value is either a group key ("legs", every exercise in the area) or a part key.
 *
 * Parts that are their own library muscle (quads, calves, lats…) filter by primary muscle. Parts
 * inside one library muscle (upper/mid/lower chest, front/side/rear delts, biceps heads, upper/lower
 * abs and obliques) use the exercise's tags in targets.ts when it has them, else its name.
 */
export interface MusclePart {
  key: string;
  label: string;
  /** The library muscle this part belongs to. */
  muscle: string;
  /** Tag in targets.ts that marks the part (tagged exercises are matched by it, not by name). */
  target?: Target;
  /** For untagged exercises: does the name point at this part? */
  byName?: (name: string) => boolean;
}

export interface MuscleFilterGroup { key: string; label: string; parts: MusclePart[] }

const has = (re: RegExp) => (name: string) => re.test(name);

// Chest: incline pressing and low-to-high flyes for the upper fibres, decline, dips and
// high-to-low flyes for the lower. Push-ups flip: feet up is upper, hands up is lower.
const UPPER_CHEST = /incline|low.?to.?high|low cable|decline push|feet.?elevated|reverse.?grip bench|landmine press|svend/;
const LOWER_CHEST = /decline|dip|high.?to.?low|high cable|incline push|hands.?elevated/;
const isUpperChest = (n: string) => UPPER_CHEST.test(n) && !/incline push|hands.?elevated|high.?to.?low/.test(n);
const isLowerChest = (n: string) => LOWER_CHEST.test(n) && !isUpperChest(n);

const REAR_DELT = /rear|back fl|reverse fl|reverse pec|face pull|bent.?over.*(lateral|raise|fly)|band pull.?apart|prone.*raise|y.?raise|w.?raise/;
const SIDE_DELT = /lateral|side raise|upright row|lu raise|side delt|cuban/;

const OBLIQUE = /oblique|side|twist|chop|russian|rotat|windmill|pallof|bicycle|saxon|torso|cross.?body crunch|heel touch|suitcase|landmine 180|wiper/;
const LOWER_ABS = /leg raise|knee raise|reverse crunch|hanging|flutter|scissor|toes?.?to.?bar|l.?sit|knee tuck|tuck|leg lift|leg pull|jackknife|pike|v.?up|dead bug|hip raise|mountain climb|ab coaster|captain/;

const LONG_HEAD_CURL = /incline|drag|bayesian|behind|lying|close.?grip|narrow/;
const SHORT_HEAD_CURL = /preacher|spider|concentration|wide.?grip|scott|prone/;
const BRACHIALIS = /hammer|reverse|zottman|cross.?body|pinwheel|rope|neutral/;

const LONG_HEAD_TRI = /overhead|french|behind|skull|lying|tate|jm press|incline.*extension|cross.?body extension/;

export const MUSCLE_FILTER_GROUPS: MuscleFilterGroup[] = [
  { key: 'chest', label: 'Chest', parts: [
    { key: 'chest:upper', label: 'Upper chest', muscle: 'chest', target: 'chestUpper', byName: isUpperChest },
    { key: 'chest:mid', label: 'Mid chest', muscle: 'chest', target: 'chestMid', byName: (n) => !isUpperChest(n) && !isLowerChest(n) },
    { key: 'chest:lower', label: 'Lower chest', muscle: 'chest', target: 'chestLower', byName: isLowerChest },
  ] },
  { key: 'shoulders', label: 'Shoulders', parts: [
    { key: 'shoulders:front', label: 'Front delts', muscle: 'shoulders', target: 'deltFront', byName: (n) => !REAR_DELT.test(n) && !SIDE_DELT.test(n) },
    { key: 'shoulders:side', label: 'Side delts', muscle: 'shoulders', target: 'deltSide', byName: (n) => SIDE_DELT.test(n) && !REAR_DELT.test(n) },
    { key: 'shoulders:rear', label: 'Rear delts', muscle: 'shoulders', target: 'deltRear', byName: has(REAR_DELT) },
  ] },
  { key: 'back', label: 'Back', parts: [
    { key: 'lats', label: 'Lats', muscle: 'lats' },
    { key: 'middle back', label: 'Middle back', muscle: 'middle back' },
    { key: 'lower back', label: 'Lower back', muscle: 'lower back' },
    { key: 'traps', label: 'Traps', muscle: 'traps' },
  ] },
  { key: 'biceps', label: 'Biceps', parts: [
    { key: 'biceps:long', label: 'Long head', muscle: 'biceps', target: 'bicepsLong', byName: (n) => LONG_HEAD_CURL.test(n) || (!SHORT_HEAD_CURL.test(n) && !BRACHIALIS.test(n)) },
    { key: 'biceps:short', label: 'Short head', muscle: 'biceps', target: 'bicepsShort', byName: (n) => SHORT_HEAD_CURL.test(n) || (!LONG_HEAD_CURL.test(n) && !BRACHIALIS.test(n)) },
    { key: 'biceps:brachialis', label: 'Brachialis (hammer)', muscle: 'biceps', target: 'brachialis', byName: has(BRACHIALIS) },
  ] },
  { key: 'triceps', label: 'Triceps', parts: [
    { key: 'triceps:long', label: 'Long head', muscle: 'triceps', target: 'tricepsLong', byName: has(LONG_HEAD_TRI) },
    { key: 'triceps:outer', label: 'Outer heads', muscle: 'triceps', target: 'tricepsOuter', byName: (n) => !LONG_HEAD_TRI.test(n) || /skull|lying/.test(n) },
  ] },
  { key: 'forearms', label: 'Forearms', parts: [{ key: 'forearms', label: 'Forearms', muscle: 'forearms' }] },
  { key: 'legs', label: 'Legs', parts: [
    { key: 'quadriceps', label: 'Quads', muscle: 'quadriceps' },
    { key: 'hamstrings', label: 'Hamstrings', muscle: 'hamstrings' },
    { key: 'glutes', label: 'Glutes', muscle: 'glutes' },
    { key: 'calves', label: 'Calves', muscle: 'calves' },
    { key: 'adductors', label: 'Inner thighs', muscle: 'adductors' },
    { key: 'abductors', label: 'Outer thighs', muscle: 'abductors' },
  ] },
  { key: 'abs', label: 'Abs', parts: [
    { key: 'abs:upper', label: 'Upper abs', muscle: 'abdominals', target: 'abs', byName: (n) => !OBLIQUE.test(n) && !LOWER_ABS.test(n) || /crunch|sit.?up|situp|bicycle/.test(n) },
    { key: 'abs:lower', label: 'Lower abs', muscle: 'abdominals', target: 'lowerAbs', byName: has(LOWER_ABS) },
    { key: 'abs:obliques', label: 'Obliques', muscle: 'abdominals', target: 'obliques', byName: has(OBLIQUE) },
  ] },
  { key: 'neck', label: 'Neck', parts: [{ key: 'neck', label: 'Neck', muscle: 'neck' }] },
];

const PARTS = new Map(MUSCLE_FILTER_GROUPS.flatMap((g) => g.parts.map((p) => [p.key, p] as const)));

/** The group a filter value belongs to: the group itself, the group holding that part, or that library muscle. */
export const muscleFilterGroup = (value: string) =>
  MUSCLE_FILTER_GROUPS.find((g) => g.key === value)
  ?? MUSCLE_FILTER_GROUPS.find((g) => g.parts.some((p) => p.key === value))
  ?? MUSCLE_FILTER_GROUPS.find((g) => g.parts.some((p) => p.muscle === value));

/** The value to filter by when a group is picked: a one-part group filters by that part. */
export const groupFilterValue = (key: string) => {
  const group = MUSCLE_FILTER_GROUPS.find((g) => g.key === key);
  return group?.parts.length === 1 ? group.parts[0].key : key;
};

/** A single library muscle for forms that need one ('' when the value spans several). */
export const singleMuscle = (value: string) => {
  const part = PARTS.get(value);
  if (part) return part.muscle;
  const muscles = new Set(MUSCLE_FILTER_GROUPS.find((g) => g.key === value)?.parts.map((p) => p.muscle));
  return muscles.size === 1 ? [...muscles][0] : value && !muscles.size ? value : '';
};

/** Tagged exercises count for a part they train at least this hard (matches the muscle-parts line). */
const PART_MIN = 0.6;

function inPart(e: Exercise, part: MusclePart): boolean {
  if (!e.primaryMuscles.includes(part.muscle)) return false;
  if (!part.target) return true;
  const move = MOVE_BY_ID.get(e.id);
  if (move) return (move.hits[part.target] ?? 0) >= PART_MIN;
  return part.byName?.(e.name.toLowerCase()) ?? true;
}

/** Does an exercise pass the muscle filter? '' lets everything through. */
export function matchesMuscleFilter(e: Exercise, value: string): boolean {
  if (!value) return true;
  const part = PARTS.get(value);
  if (part) return inPart(e, part);
  const group = MUSCLE_FILTER_GROUPS.find((g) => g.key === value);
  if (group) return group.parts.some((p) => e.primaryMuscles.includes(p.muscle));
  return e.primaryMuscles.includes(value);
}
