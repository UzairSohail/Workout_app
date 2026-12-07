import { describe, expect, it } from 'vitest';
import { draftFor, type DayDraft } from './dayDraft';
import type { Workout } from '../types';

const w = (o: Partial<Workout>): Workout => ({ id: 'x', name: 'Push', startedAt: 0, exercises: [], ...o });
const draft: DayDraft = { programId: 'p', dayId: 'push', workout: w({}), daysKey: '[]', savedAt: 1000 };

describe('draftFor', () => {
  it('applies to the same program and day', () => {
    expect(draftFor(draft, 'p', 'push', [])).toBe(draft);
  });
  it('ignores another day or program', () => {
    expect(draftFor(draft, 'p', 'pull', [])).toBeUndefined();
    expect(draftFor(draft, 'q', 'push', [])).toBeUndefined();
  });
  it('is used up once that day is done after it was saved', () => {
    expect(draftFor(draft, 'p', 'push', [w({ programId: 'p', dayId: 'push', startedAt: 500, finishedAt: 600 })])).toBe(draft);
    expect(draftFor(draft, 'p', 'push', [w({ programId: 'p', dayId: 'push', startedAt: 2000, finishedAt: 3000 })])).toBeUndefined();
  });
});
