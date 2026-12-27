import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { withExtras } from './exercises';
import { toMotion } from './exercise3d';
import type { Exercise } from './types';

const library = withExtras(JSON.parse(readFileSync('public/exercises.json', 'utf8')) as Exercise[]);
const motions = JSON.parse(readFileSync('public/exercise3d.json', 'utf8')) as Record<string, Parameters<typeof toMotion>[0]>;

describe('3D motion index', () => {
  it('only points at exercises that exist', () => {
    const ids = new Set(library.map((e) => e.id));
    expect(Object.keys(motions).filter((id) => !ids.has(id))).toEqual([]);
  });

  it('uses each clip once and keeps ids unique', () => {
    const clips = Object.values(motions).map((m) => toMotion(m)!.clip);
    expect(new Set(clips).size).toBe(clips.length);
    expect(new Set(library.map((e) => e.id)).size).toBe(library.length);
  });

  it('reads mistakes and muscle shares', () => {
    const squat = toMotion(motions[library.find((e) => e.name === 'Goblet Squat')!.id])!;
    expect(squat.shares[0]).toBe(1);
    expect(squat.mistakes[0]).toMatchObject({ id: expect.any(String), label: expect.any(String), region: expect.any(String) });
  });
});
