import { useMemo } from 'react';
import { exerciseParts, workoutCoverage } from '../logic/workoutCoverage';
import type { Exercise } from '../types';
import { TargetIcon } from './Icons';

/** Which parts of which muscles this exercise trains: the main ones first, then the ones it helps. */
export function ExerciseParts({ exercise }: { exercise: Exercise | undefined }) {
  const { main, also } = exerciseParts(exercise);
  if (!main.length) return null;
  return (
    <span className="ex-parts">
      <TargetIcon />
      <span><b>{main.join(' · ')}</b>{also.length > 0 && <span className="muted"> · also {also.map((x) => x.charAt(0).toLowerCase() + x.slice(1)).join(', ')}</span>}</span>
    </span>
  );
}

/** One short line of the main muscle parts, for list rows. */
export function PartsLine({ exercise }: { exercise: Exercise | undefined }) {
  const { main } = exerciseParts(exercise);
  return main.length ? <small className="ex-row-parts">{main.join(' · ')}</small> : null;
}

/** A note at the top of a workout: what it trains and what it leaves for another day. */
export function CoverageNote({ exercises }: { exercises: (Exercise | undefined)[] }) {
  const { covered, skipped } = useMemo(() => workoutCoverage(exercises), [exercises.map((e) => e?.id).join()]);
  if (!covered.length) return null;
  return (
    <section className="coverage-note" aria-label="What this workout covers">
      <p><span className="cov-tag ok">Covers</span>
        {covered.map((c, i) => <span key={c.group}>{i > 0 && ' · '}<b>{c.label}</b>{c.parts.length > 0 && ` (${c.parts.join(', ')})`}</span>)}
      </p>
      <p><span className="cov-tag skip">Skips</span>{skipped.length ? skipped.join(' · ') : 'Nothing'}</p>
    </section>
  );
}
