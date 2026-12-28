import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { useBackClose } from '../backButton';
import { useExercises } from '../exercises';
import { useMotion } from '../exercise3d';
import { ExerciseImage } from './ExerciseImage';

const Motion3D = lazy(() => import('./Motion3D'));

/** Mid-workout "how to": the exercise moving in 3D (or its photos), common mistakes and the steps. */
export function HowToSheet({ exerciseId, onClose }: { exerciseId: string; onClose: () => void }) {
  useBackClose(onClose);
  const { byId } = useExercises();
  const ex = byId.get(exerciseId);
  const motion = useMotion(exerciseId);
  const [failed, setFailed] = useState(false);
  if (!ex) return null;
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={`How to do ${ex.name}`}>
      <div className="modal-head">
        <h2>{ex.name}</h2>
        <button className="ghost" onClick={onClose}>Close</button>
      </div>
      <div className="modal-body how-to">
        {motion && !failed ? (
          <Suspense fallback={<div className="hero placeholder" />}>
            <Motion3D motion={motion} name={ex.name} onFail={() => setFailed(true)} />
          </Suspense>
        ) : <ExerciseImage exercise={ex} animate className="hero" />}
        {ex.instructions.length > 0 && (
          <section>
            <h3>How to do it</h3>
            <ol>{ex.instructions.map((s, i) => <li key={i}>{s}</li>)}</ol>
          </section>
        )}
        <Link className="link small align-center" to={`/exercises/${exerciseId}`}>Exercise info, notes and form video</Link>
      </div>
    </div>
  );
}
