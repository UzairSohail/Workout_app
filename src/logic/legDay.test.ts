import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Exercise, Workout } from '../types';
import { fitDay, generateProgram, generateToday, legFree, SESSION_MINUTES, type SplitKind } from './generator';
import { covers } from './generator';
import { MOVE_BY_ID } from './targets';
import { workoutCoverage } from './workoutCoverage';
import { BUILT_IN_PROGRAMS } from '../programs';
import { withExtras } from '../exercises';

// Nacho: leg, glute and hamstring work belongs on leg day only. Pull day had a deadlift and listed
// "Skips: Hamstrings (curl), Side glutes".
const library: Exercise[] = withExtras(JSON.parse(readFileSync(new URL('../../public/exercises.json', import.meta.url), 'utf8')));
const byId = new Map(library.map((e) => [e.id, e]));
const NON_LEG = /^(push|pull|upper|chest|back|shoulders|arms)/i;
const legIds = (ids: string[]) => ids.filter((id) => { const mv = MOVE_BY_ID.get(id); return mv && !legFree(mv); });
const LEG_LABELS = /quad|rectus|hamstring|glute|calves/i;

describe('legs stay on leg day', () => {
  it('generated push, pull and upper days have no leg or hinge exercises, finisher included', () => {
    for (const split of ['auto', 'ppl', 'upperLower', 'bro'] as SplitKind[])
      for (const days of [3, 4, 5, 6])
        for (const minutes of SESSION_MINUTES)
          for (const equipment of ['gym', 'dumbbells', 'bodyweight'] as const) {
            const p = generateProgram({ goal: 'muscle', days, experience: 'intermediate', equipment, minutes, split }, 'p');
            for (const d of p.days.filter((x) => NON_LEG.test(x.name))) {
              const ids = d.exercises.map((e) => e.exerciseId);
              expect(legIds(ids), `${split} ${days}d ${minutes}m ${equipment} ${d.name}`).toEqual([]);
              const cov = workoutCoverage(ids.map((id) => byId.get(id)));
              expect(cov.skipped.filter((s) => LEG_LABELS.test(s)), d.name).toEqual([]);
              expect(cov.covered.map((c) => c.group).filter((g) => ['quads', 'hams', 'glutes', 'calves'].includes(g)), d.name).toEqual([]);
            }
          }
  });

  it('leg days still cover the hinge (hamstrings at the hip)', () => {
    for (const split of ['ppl', 'upperLower', 'bro'] as SplitKind[])
      for (const minutes of [45, 60, 90]) {
        const p = generateProgram({ goal: 'muscle', days: split === 'upperLower' ? 4 : split === 'bro' ? 5 : 3, experience: 'intermediate', equipment: 'gym', minutes, split }, 'p');
        const legDays = p.days.filter((d) => !NON_LEG.test(d.name));
        expect(legDays.some((d) => d.exercises.some((e) => covers(MOVE_BY_ID.get(e.exerciseId) ?? { hits: {} }, 'hamsHip'))), `${split} ${minutes}`).toBe(true);
      }
  });

  it('built-in PPL pull day is back and biceps only, and its legs day keeps the Romanian deadlift', () => {
    const ppl = BUILT_IN_PROGRAMS.find((p) => p.id === 'builtin-ppl')!;
    const pull = ppl.days.find((d) => d.name === 'Pull')!;
    const ids = pull.exercises.map((e) => e.exerciseId);
    expect(ids).not.toContain('Barbell_Deadlift');
    expect(legIds(ids)).toEqual([]);
    expect(workoutCoverage(ids.map((id) => byId.get(id))).skipped.filter((s) => LEG_LABELS.test(s))).toEqual([]);
    expect(ppl.days.find((d) => d.name === 'Legs')!.exercises.map((e) => e.exerciseId)).toContain('Romanian_Deadlift');
  });

  it('built-in push, pull, upper and bro upper days have no leg exercises', () => {
    for (const id of ['builtin-ppl', 'builtin-upper-lower', 'builtin-bro']) {
      const p = BUILT_IN_PROGRAMS.find((x) => x.id === id)!;
      for (const d of p.days.filter((x) => NON_LEG.test(x.name))) expect(legIds(d.exercises.map((e) => e.exerciseId)), d.name).toEqual([]);
    }
  });

  it('filling up a pull day or adding its finisher adds no leg work', () => {
    const pull = BUILT_IN_PROGRAMS.find((p) => p.id === 'builtin-ppl')!.days.find((d) => d.name === 'Pull')!;
    for (let n = 3; n <= 12; n++) {
      const d = fitDay(pull, { size: { kind: 'exercises', n }, finisher: true });
      expect(legIds(d.exercises.map((e) => e.exerciseId)), `n=${n}`).toEqual([]);
    }
    const long = fitDay(pull, { size: { kind: 'minutes', n: 120 }, finisher: true });
    expect(legIds(long.exercises.map((e) => e.exerciseId))).toEqual([]);
  });

  it('"Just today" pull, push and upper sessions have no leg work', () => {
    const none: Workout[] = [];
    for (const kind of ['Pull', 'Push', 'Upper Body'])
      for (const minutes of SESSION_MINUTES) {
        const p = generateToday({ goal: 'muscle', experience: 'intermediate', equipment: 'gym', minutes, kind }, none, byId);
        expect(legIds(p.day.exercises.map((e) => e.exerciseId)), `${kind} ${minutes}`).toEqual([]);
      }
  });
});
