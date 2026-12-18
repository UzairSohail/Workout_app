import { describe, expect, it } from 'vitest';
import { filterExercises } from '../components/ExercisePicker';
import { MUSCLES } from '../exercises';
import { groupFilterValue, MUSCLE_FILTER_GROUPS, muscleFilterGroup, singleMuscle } from './muscleFilter';
import type { Exercise } from '../types';

const ex = (id: string, muscle: string, name = id) =>
  ({ id, name, category: 'strength', equipment: 'machine', primaryMuscles: [muscle], secondaryMuscles: [], instructions: [], images: [] }) as Exercise;

const all = [
  ex('Leg Extension', 'quadriceps'), ex('Calf Raise', 'calves'), ex('Leg Curl', 'hamstrings'),
  // Tagged in targets.ts, matched by their tags.
  ex('Incline_Dumbbell_Press', 'chest'), ex('Barbell_Bench_Press_-_Medium_Grip', 'chest'), ex('Dips_-_Chest_Version', 'chest'),
  ex('Face_Pull', 'shoulders'), ex('Side_Lateral_Raise', 'shoulders'), ex('Dumbbell_Shoulder_Press', 'shoulders'),
  // Untagged, matched by name.
  ex('a', 'chest', 'Smith Machine Incline Bench Press'), ex('b', 'chest', 'Decline Cable Fly'), ex('c', 'chest', 'Pec Deck'),
  ex('d', 'shoulders', 'Cable Rear Delt Fly'), ex('e', 'shoulders', 'Machine Lateral Raise'),
  ex('f', 'abdominals', 'Hanging Knee Raise'), ex('g', 'abdominals', 'Cable Woodchop'), ex('h', 'abdominals', 'Cable Crunch'),
  ex('i', 'biceps', 'Spider Curl'), ex('j', 'biceps', 'Cross Body Hammer Curl'), ex('k', 'triceps', 'Cable Overhead Triceps Extension'),
];
const ids = (muscle: string) => filterExercises(all, '', muscle, '', true).map((e) => e.id);

describe('muscle subgroup filter', () => {
  it('a group shows all of its exercises', () => {
    expect(ids('legs')).toEqual(['Leg Extension', 'Calf Raise', 'Leg Curl']);
    expect(ids('chest')).toHaveLength(6);
  });
  it('a muscle part shows only that muscle', () => {
    expect(ids('quadriceps')).toEqual(['Leg Extension']);
    expect(ids('calves')).toEqual(['Calf Raise']);
  });
  it('chest splits into upper, mid and lower', () => {
    expect(ids('chest:upper')).toEqual(['Incline_Dumbbell_Press', 'a']);
    expect(ids('chest:mid')).toEqual(['Barbell_Bench_Press_-_Medium_Grip', 'c']);
    expect(ids('chest:lower')).toEqual(['Dips_-_Chest_Version', 'b']);
  });
  it('shoulders split into front, side and rear delts', () => {
    expect(ids('shoulders:front')).toEqual(['Dumbbell_Shoulder_Press']);
    expect(ids('shoulders:side')).toEqual(['Side_Lateral_Raise', 'e']);
    expect(ids('shoulders:rear')).toEqual(['Face_Pull', 'd']);
  });
  it('abs split into upper, lower and obliques', () => {
    expect(ids('abs:upper')).toEqual(['h']);
    expect(ids('abs:lower')).toEqual(['f']);
    expect(ids('abs:obliques')).toEqual(['g']);
  });
  it('arms split by head', () => {
    expect(ids('biceps:short')).toEqual(['i']);
    expect(ids('biceps:brachialis')).toEqual(['j']);
    expect(ids('triceps:long')).toEqual(['k']);
  });
  it('one-part groups filter by that part', () => {
    expect(groupFilterValue('neck')).toBe('neck');
    expect(groupFilterValue('legs')).toBe('legs');
  });
  it('every library muscle is in exactly one group', () => {
    const listed = new Set(MUSCLE_FILTER_GROUPS.flatMap((g) => g.parts.map((p) => p.muscle)));
    expect([...listed].sort()).toEqual([...MUSCLES].sort());
    for (const m of MUSCLES) expect(muscleFilterGroup(m)).toBeDefined();
  });
  it('custom exercise form only gets a single muscle', () => {
    expect(singleMuscle('legs')).toBe('');
    expect(singleMuscle('calves')).toBe('calves');
    expect(singleMuscle('chest:upper')).toBe('chest');
    expect(singleMuscle('abs')).toBe('abdominals');
  });
});
