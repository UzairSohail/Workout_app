import { describe, expect, it } from 'vitest';
import { breakGroup, moveExercise, toggleLink } from './reorder';

type E = { id: string; supersetWithNext?: boolean };
/** 'A=B C' means A and B are a superset, C stands alone. */
const parse = (s: string): E[] => s.split(' ').flatMap((g) => g.split('=').map((id, k, all) => (k < all.length - 1 ? { id, supersetWithNext: true } : { id })));
const show = (l: E[]) => l.map((e, i) => e.id + (e.supersetWithNext && i < l.length - 1 ? '=' : ' ')).join('').trim();

describe('moveExercise', () => {
  it('swaps two single exercises', () => {
    expect(show(moveExercise(parse('A B C'), 2, -1))).toBe('A C B');
    expect(show(moveExercise(parse('A B C'), 0, 1))).toBe('B A C');
  });
  it('swaps inside a superset and keeps it', () => {
    expect(show(moveExercise(parse('A=B C'), 1, -1))).toBe('B=A C');
  });
  it('jumps over a whole superset', () => {
    expect(show(moveExercise(parse('A=B C'), 2, -1))).toBe('C A=B');
    expect(show(moveExercise(parse('C A=B=D'), 0, 1))).toBe('A=B=D C');
  });
  it('leaves a superset from its edge', () => {
    expect(show(moveExercise(parse('X A=B'), 1, -1))).toBe('A X B');
    expect(show(moveExercise(parse('A=B X'), 1, 1))).toBe('A X B');
  });
  it('does nothing past the ends', () => {
    expect(show(moveExercise(parse('A B'), 0, -1))).toBe('A B');
    expect(show(moveExercise(parse('A B'), 1, 1))).toBe('A B');
  });
  it('never leaves a link on the last exercise', () => {
    const out = moveExercise(parse('A B=C'), 0, 1);
    expect(show(out)).toBe('B=C A');
    expect(out[2].supersetWithNext).toBeUndefined();
  });
});

describe('toggleLink / breakGroup', () => {
  it('joins and splits neighbours', () => {
    expect(show(toggleLink(parse('A B C'), 1))).toBe('A B=C');
    expect(show(toggleLink(parse('A=B=C'), 0))).toBe('A B=C');
  });
  it('breaks a whole superset', () => {
    expect(show(breakGroup(parse('X A=B=C Y'), 2))).toBe('X A B C Y');
  });
});
