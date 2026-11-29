import { describe, expect, it } from 'vitest';
import { hasUpdate, parseBuild } from './appUpdate';

describe('app update', () => {
  it('reads the build from the release notes', () => {
    expect(parseBuild('Download Workout.apk...\n\nBuild 42')).toBe(42);
    expect(parseBuild('Download Workout.apk on your phone.')).toBeNull();
    expect(parseBuild(null)).toBeNull();
  });
  it('only offers an update for a newer build', () => {
    expect(hasUpdate({ installed: 40, latest: 42 })).toBe(true);
    expect(hasUpdate({ installed: 42, latest: 42 })).toBe(false);
    expect(hasUpdate({ installed: null, latest: 42 })).toBe(false);
    expect(hasUpdate({ installed: 40, latest: null })).toBe(false);
  });
});
