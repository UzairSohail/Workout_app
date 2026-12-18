import { describe, expect, it } from 'vitest';
import { filterExercises } from './ExercisePicker';
import { groupFilterValue, MUSCLES, MUSCLE_FILTER_GROUPS, muscleFilterGroup, singleMuscle } from '../exercises';
import type { Exercise } from '../types';

const ex = (id: string, muscle: string) =>
  ({ id, name: id, category: 'strength', equipment: 'machine', primaryMuscles: [muscle], secondaryMuscles: [], instructions: [], images: [] }) as Exercise;

const all = [ex('Leg Extension', 'quadriceps'), ex('Calf Raise', 'calves'), ex('Leg Curl', 'hamstrings'), ex('Bench Press', 'chest'), ex('Crunch', 'abdominals')];
const ids = (muscle: string) => filterExercises(all, '', muscle, '', true).map((e) => e.id);

describe('muscle subgroup filter', () => {
  it('a group shows all of its muscles', () => {
    expect(ids('legs')).toEqual(['Leg Extension', 'Calf Raise', 'Leg Curl']);
  });
  it('a subgroup shows only that muscle', () => {
    expect(ids('quadriceps')).toEqual(['Leg Extension']);
    expect(ids('calves')).toEqual(['Calf Raise']);
  });
  it('one-muscle groups filter by that muscle', () => {
    expect(groupFilterValue('core')).toBe('abdominals');
    expect(groupFilterValue('legs')).toBe('legs');
    expect(ids(groupFilterValue('core'))).toEqual(['Crunch']);
  });
  it('every library muscle is in exactly one group', () => {
    const listed = MUSCLE_FILTER_GROUPS.flatMap((g) => g.muscles.map((m) => m.muscle));
    expect([...listed].sort()).toEqual([...MUSCLES].sort());
    for (const m of MUSCLES) expect(muscleFilterGroup(m)).toBeDefined();
  });
  it('custom exercise form only gets a single muscle', () => {
    expect(singleMuscle('legs')).toBe('');
    expect(singleMuscle('calves')).toBe('calves');
  });
});
