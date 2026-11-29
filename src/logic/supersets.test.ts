import { describe, expect, it } from 'vitest';
import { pairSupersets } from './supersets';
import { generateProgram, generateToday } from './generator';
import { MOVE_BY_ID } from './targets';
import type { PlannedExercise } from '../types';

const ex = (exerciseId: string, rest = 75, sets = 3): PlannedExercise => ({ exerciseId, sets, repMin: 10, repMax: 15, rest });
const compound = (id: string) => !!MOVE_BY_ID.get(id)?.compound;

describe('pairSupersets', () => {
  it('pairs opposing accessories and leaves compound lifts as straight sets', () => {
    const ids = [...MOVE_BY_ID.values()];
    const bench = ids.find((m) => m.id === 'Barbell_Bench_Press_-_Medium_Grip')!.id;
    const curl = ids.find((m) => !m.compound && Object.keys(m.hits).some((t) => t.startsWith('biceps')))!.id;
    const tri = ids.find((m) => !m.compound && Object.keys(m.hits).some((t) => t.startsWith('triceps')) && !Object.keys(m.hits).some((t) => t.startsWith('chest')))!.id;
    const out = pairSupersets([ex(bench, 120), ex(curl, 60), ex(tri, 90)]);
    expect(out.map((e) => e.exerciseId)).toEqual([bench, curl, tri]);
    expect(out[0].supersetWithNext).toBeUndefined();
    expect(out[1].supersetWithNext).toBe(true);
    expect(out[2].rest).toBe(90);
  });

  it('gives generated days supersets of isolation work only', () => {
    const program = generateProgram({ goal: 'muscle', days: 4, experience: 'intermediate', equipment: 'gym', minutes: 60, split: 'upperLower' }, 'p');
    let pairs = 0;
    for (const d of program.days) {
      const out = pairSupersets(d.exercises);
      expect(out.map((e) => e.exerciseId).sort()).toEqual(d.exercises.map((e) => e.exerciseId).sort());
      out.forEach((e, i) => {
        if (!e.supersetWithNext) return;
        pairs++;
        expect(compound(e.exerciseId)).toBe(false);
        expect(compound(out[i + 1].exerciseId)).toBe(false);
        expect(out[i + 1].supersetWithNext).toBeUndefined();
      });
    }
    expect(pairs).toBeGreaterThan(0);
  });

  it('pairs a Just today workout too', () => {
    const plan = generateToday({ goal: 'muscle', experience: 'intermediate', equipment: 'gym', minutes: 60, kind: 'Upper Body' }, [], new Map());
    expect(pairSupersets(plan.day.exercises).some((e) => e.supersetWithNext)).toBe(true);
  });
});
