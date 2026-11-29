import { describe, expect, it, vi } from 'vitest';
import { backStep } from './backButton';

const base = () => ({ closers: [] as { close: () => void }[], openMenus: [] as HTMLDetailsElement[], historyIndex: 0, pathname: '/', goBack: vi.fn(), goHome: vi.fn() });

describe('backStep', () => {
  it('closes the newest sheet first', () => {
    const a = { close: vi.fn() }, b = { close: vi.fn() };
    const o = { ...base(), closers: [a, b], historyIndex: 3 };
    expect(backStep(o)).toBe('closed');
    expect(b.close).toHaveBeenCalled();
    expect(a.close).not.toHaveBeenCalled();
    expect(o.goBack).not.toHaveBeenCalled();
  });
  it('closes an open menu before leaving the page', () => {
    const menu = { open: true } as HTMLDetailsElement;
    const o = { ...base(), openMenus: [menu], historyIndex: 2 };
    expect(backStep(o)).toBe('closed');
    expect(menu.open).toBe(false);
  });
  it('goes back a page when there is one', () => {
    const o = { ...base(), historyIndex: 1, pathname: '/history' };
    expect(backStep(o)).toBe('back');
    expect(o.goBack).toHaveBeenCalled();
  });
  it('goes to Today when opened straight onto another page', () => {
    const o = { ...base(), pathname: '/workout' };
    expect(backStep(o)).toBe('home');
    expect(o.goHome).toHaveBeenCalled();
  });
  it('leaves the app only from Today with nothing behind it', () => {
    expect(backStep(base())).toBe('exit');
  });
});
