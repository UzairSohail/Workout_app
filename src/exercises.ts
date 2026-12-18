import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { ALIASES, EQUIPMENT_FIXES, EXTRA_EXERCISES, INSTRUCTIONS, RENAMES, SIMILAR_PHOTOS } from './data/extraExercises';
import type { Exercise } from './types';

/** Pinned commit of github.com/yuhonas/free-exercise-db (public domain). Keep in sync with scripts/build-exercises.mjs. */
export const FEDB_COMMIT = 'f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5';
const CDN = `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@${FEDB_COMMIT}/exercises/`;
const FALLBACK = `https://raw.githubusercontent.com/yuhonas/free-exercise-db/${FEDB_COMMIT}/exercises/`;

export const imageUrl = (path: string, fallback = false) => (fallback ? FALLBACK : CDN) + path;

let libraryPromise: Promise<Exercise[]> | null = null;

export function loadLibrary(): Promise<Exercise[]> {
  libraryPromise ??= fetch(`${import.meta.env.BASE_URL}exercises.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`Failed to load exercises (${r.status})`);
      return r.json() as Promise<Exercise[]>;
    })
    .then(withExtras)
    .catch((e) => {
      libraryPromise = null;
      throw e;
    });
  return libraryPromise;
}

/** Adds the app's own exercises, everyday-name aliases and clearer machine names to the free-exercise-db list. */
export function withExtras(library: Exercise[]): Exercise[] {
  const byName = new Map(library.map((e) => [e.name, e]));
  // Extras have no photos of their own; borrow a similar movement's, labelled as such.
  const extras = EXTRA_EXERCISES.map((e) => {
    const similar = byName.get(SIMILAR_PHOTOS[e.name]);
    return similar?.images.length ? { ...e, images: similar.images, similarTo: similar.name } : e;
  });
  return [...library, ...extras]
    .map((e) => {
      const aliases = [...(ALIASES[e.id] ?? []), ...(RENAMES[e.id] ? [e.name] : [])];
      return { ...e, name: RENAMES[e.id] ?? e.name, equipment: EQUIPMENT_FIXES[e.id] ?? e.equipment, instructions: INSTRUCTIONS[e.id] ?? e.instructions, ...(aliases.length ? { aliases } : {}) };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Built-in library merged with the user's custom exercises, plus an id lookup. */
export function useExercises() {
  const [library, setLibrary] = useState<Exercise[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const custom = useLiveQuery(() => db.customExercises.toArray(), []);

  useEffect(() => {
    loadLibrary().then(setLibrary, (e: Error) => setError(e.message));
  }, []);

  return useMemo(() => {
    const all = [...(custom ?? []), ...(library ?? [])];
    const byId = new Map(all.map((e) => [e.id, e]));
    return { all, byId, loading: (!library || !custom) && !error, error };
  }, [library, custom, error]);
}

export const MUSCLES = [
  'chest', 'shoulders', 'triceps', 'biceps', 'forearms', 'lats', 'middle back', 'lower back', 'traps',
  'abdominals', 'quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors', 'neck',
];

/**
 * Muscle filter: pick a body area first, then one of its muscles. A group's key ("legs") filters to
 * every muscle in it; a muscle ("calves") filters to just that one.
 */
export const MUSCLE_FILTER_GROUPS: { key: string; label: string; muscles: { muscle: string; label: string }[] }[] = [
  { key: 'chest', label: 'Chest', muscles: [{ muscle: 'chest', label: 'Chest' }] },
  { key: 'shoulders', label: 'Shoulders', muscles: [{ muscle: 'shoulders', label: 'Shoulders' }] },
  { key: 'back', label: 'Back', muscles: [
    { muscle: 'lats', label: 'Lats' }, { muscle: 'middle back', label: 'Middle back' },
    { muscle: 'lower back', label: 'Lower back' }, { muscle: 'traps', label: 'Traps' },
  ] },
  { key: 'arms', label: 'Arms', muscles: [
    { muscle: 'biceps', label: 'Biceps' }, { muscle: 'triceps', label: 'Triceps' }, { muscle: 'forearms', label: 'Forearms' },
  ] },
  { key: 'legs', label: 'Legs', muscles: [
    { muscle: 'quadriceps', label: 'Quads' }, { muscle: 'hamstrings', label: 'Hamstrings' }, { muscle: 'glutes', label: 'Glutes' },
    { muscle: 'calves', label: 'Calves' }, { muscle: 'adductors', label: 'Inner thighs' }, { muscle: 'abductors', label: 'Outer thighs' },
  ] },
  { key: 'core', label: 'Abs', muscles: [{ muscle: 'abdominals', label: 'Abs' }] },
  { key: 'neck', label: 'Neck', muscles: [{ muscle: 'neck', label: 'Neck' }] },
];

/** The filter group a muscle filter value belongs to: the group itself, or the group holding that muscle. */
export const muscleFilterGroup = (value: string) =>
  MUSCLE_FILTER_GROUPS.find((g) => g.key === value) ?? MUSCLE_FILTER_GROUPS.find((g) => g.muscles.some((m) => m.muscle === value));

/** The value to filter by when a group is picked: a one-muscle group filters by that muscle. */
export const groupFilterValue = (key: string) => {
  const group = MUSCLE_FILTER_GROUPS.find((g) => g.key === key);
  return group?.muscles.length === 1 ? group.muscles[0].muscle : key;
};

/** A single library muscle for forms that need one ('' for a whole group). */
export const singleMuscle = (value: string) => {
  const muscles = musclesForFilter(value);
  return muscles.length === 1 ? muscles[0] : '';
};

/** The library muscles a muscle filter value (a group key or a single muscle) lets through. */
export function musclesForFilter(value: string): string[] {
  if (!value) return [];
  const group = MUSCLE_FILTER_GROUPS.find((g) => g.key === value);
  return group ? group.muscles.map((m) => m.muscle) : [value];
}

export const EQUIPMENT = [
  'barbell', 'dumbbell', 'cable', 'machine', 'body only', 'kettlebells', 'bands', 'e-z curl bar',
  'medicine ball', 'exercise ball', 'foam roll', 'other',
];

export const exerciseName = (byId: Map<string, Exercise>, id: string) =>
  byId.get(id)?.name ?? id.replace(/_/g, ' ');

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
