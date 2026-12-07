import { useBackClose } from '../backButton';
import { exerciseName } from '../exercises';
import { moveExercise, toggleLink } from '../logic/reorder';
import type { Exercise, LoggedExercise } from '../types';
import { ExerciseImage } from './ExerciseImage';
import { ArrowDown, ArrowUp } from './Icons';
import { CoverageNote, PartsLine } from './MuscleParts';

/**
 * The whole workout as a list: move exercises up or down, and join or split supersets with the link
 * between two neighbours. Changes apply straight away.
 */
export function ReorderSheet({ exercises, byId, onChange, onClose }: {
  exercises: LoggedExercise[];
  byId: Map<string, Exercise>;
  onChange: (next: LoggedExercise[]) => void;
  onClose: () => void;
}) {
  useBackClose(onClose);
  const last = exercises.length - 1;
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Reorder and supersets">
      <div className="modal-head">
        <h2>Order and supersets</h2>
        <button className="ghost" onClick={onClose}>Done</button>
      </div>
      <div className="modal-body">
        <p className="muted small">Move exercises with the arrows. Tap the link between two exercises to do them back to back as a superset, or tap it again to split them.</p>
        <CoverageNote exercises={exercises.map((e) => byId.get(e.exerciseId))} />
        <ol className="reorder-list">
          {exercises.map((le, i) => {
            const name = exerciseName(byId, le.exerciseId);
            const inSet = !!(le.supersetWithNext && i < last) || !!exercises[i - 1]?.supersetWithNext;
            const done = le.sets.filter((s) => s.done).length;
            return (
              <li key={`${i}:${le.exerciseId}`}>
                <div className={`reorder-row ${inSet ? 'linked' : ''}`}>
                  <ExerciseImage exercise={byId.get(le.exerciseId)} />
                  <span className="grow">
                    <strong>{name}</strong>
                    <small className="muted">{done ? `${done}/${le.sets.length} sets done` : `${le.sets.length} sets`}</small>
                    <PartsLine exercise={byId.get(le.exerciseId)} />
                  </span>
                  <button className="icon-btn" aria-label={`Move ${name} up`} disabled={i === 0} onClick={() => onChange(moveExercise(exercises, i, -1))}><ArrowUp /></button>
                  <button className="icon-btn" aria-label={`Move ${name} down`} disabled={i === last} onClick={() => onChange(moveExercise(exercises, i, 1))}><ArrowDown /></button>
                </div>
                {i < last && (
                  <button className={`reorder-link ${le.supersetWithNext ? 'on' : ''}`} aria-pressed={!!le.supersetWithNext}
                    onClick={() => onChange(toggleLink(exercises, i))}>
                    {le.supersetWithNext ? 'Superset · tap to split' : '+ Superset'}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
