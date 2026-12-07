import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { useBackClose } from '../backButton';
import { db, saveForLater } from '../db';
import { exerciseName, useExercises } from '../exercises';
import { fmtReps } from '../format';
import { useActiveWorkout, useFinished, useSettings } from '../hooks';
import { addSet, removeExercise, removeSet, workSets } from '../logic/planEdit';
import { SCHEME_LABEL } from '../logic/schemes';
import { beginWorkout, buildWorkout, defaultMode, newLoggedExercise, startWorkout, withSide, type BuiltWorkout, type StartOptions } from '../logic/session';
import type { Exercise, LoggedExercise, Workout } from '../types';
import { ExerciseImage } from './ExerciseImage';
import { ExercisePicker } from './ExercisePicker';
import { CoverageNote, PartsLine } from './MuscleParts';
import { PlayIcon, PlusIcon, XIcon } from './Icons';
import { ReorderSheet } from './ReorderSheet';
import { toast } from './UndoBar';

/**
 * Look at a workout before starting it and change it: sets, order, supersets, add or drop exercises.
 * `saved`: a saved workout, edited in place so the changes stay for next time.
 * `opts`: a split day or generated workout, built now; changes are for this session only.
 */
export function PlanPreview({ saved, opts, onClose }: { saved?: Workout; opts?: StartOptions; onClose: () => void }) {
  useBackClose(onClose);
  const navigate = useNavigate();
  const { byId } = useExercises();
  const settings = useSettings();
  const finished = useFinished();
  const active = useActiveWorkout();
  const notes = useLiveQuery(async () => new Map((await db.exerciseNotes.toArray()).map((n) => [n.exerciseId, n])), []);
  const [built, setBuilt] = useState<BuiltWorkout>();
  const [plan, setPlan] = useState<Workout | undefined>(saved);
  const [reordering, setReordering] = useState(false);
  const [picking, setPicking] = useState(false);
  const [swapIndex, setSwapIndex] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!opts || saved) return;
    let live = true;
    buildWorkout(opts, byId).then((b) => { if (live) { setBuilt(b); setPlan(b.workout); } });
    return () => { live = false; };
    // Build once when opened; later edits change the plan, not the source.
  }, []);

  const change = (exercises: LoggedExercise[]) => {
    if (!plan) return;
    const next = { ...plan, exercises };
    setPlan(next);
    if (saved) db.savedWorkouts.put(next);
  };
  const edit = (i: number, f: (le: LoggedExercise) => LoggedExercise) => plan && change(plan.exercises.map((e, j) => (j === i ? f(e) : e)));

  const start = async () => {
    if (!plan) return;
    setBusy(true);
    if (saved) await startWorkout({ copyOf: plan }, byId);
    else if (built) await beginWorkout({ ...built, workout: plan });
    navigate('/workout');
  };

  const keep = async () => {
    if (!plan) return;
    const replaced = await saveForLater(plan);
    toast(`${replaced ? 'Updated' : 'Saved'} "${plan.name.trim() || 'My workout'}". Find it in More ways on Today.`);
    onClose();
  };

  const add = (exerciseId: string) => {
    if (!plan || !finished) return;
    const pref = notes?.get(exerciseId);
    const le = newLoggedExercise(exerciseId, 3, 8, 12, settings.defaultRest, finished, byId, settings, pref?.mode ?? defaultMode(byId.get(exerciseId)));
    change([...plan.exercises, withSide(le, byId.get(exerciseId), pref?.perSide)]);
  };

  /** Puts another exercise in slot i: same sets, reps, rest and superset link, weights from its own history. */
  const swap = (i: number, ex: Exercise) => {
    if (!plan || !finished) return;
    const old = plan.exercises[i];
    const pref = notes?.get(ex.id);
    const mode = pref?.mode ?? defaultMode(ex);
    const [repMin, repMax] = old.mode === 'time' && mode === 'reps' ? [8, 12] : mode === 'time' && old.mode !== 'time' ? [30, 60] : [old.repMin, old.repMax];
    const fresh = withSide(newLoggedExercise(ex.id, workSets(old) || 3, repMin, repMax, old.rest, finished, byId, settings, mode), ex, pref?.perSide);
    if (old.supersetWithNext) fresh.supersetWithNext = true;
    change(plan.exercises.map((e, j) => (j === i ? fresh : e)));
  };

  const list = plan?.exercises ?? [];
  const last = list.length - 1;
  const totalSets = list.reduce((n, e) => n + workSets(e), 0);

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={plan?.name ?? 'Workout'}>
      <div className="modal-head">
        <h2>{plan?.name ?? 'Getting it ready…'}</h2>
        <button className="ghost" onClick={onClose}>Close</button>
      </div>
      <div className="modal-body">
        {plan && (
          <>
            <p className="muted small">
              {list.length} exercise{list.length === 1 ? '' : 's'} · {totalSets} sets.{' '}
              {saved ? 'Changes are saved for next time.' : 'Changes are for this workout only.'} Tap an exercise to swap it.
            </p>
            <CoverageNote exercises={list.map((e) => byId.get(e.exerciseId))} />
            <ol className="reorder-list plan-list">
              {list.map((le, i) => {
                const name = exerciseName(byId, le.exerciseId);
                const ex = byId.get(le.exerciseId);
                const inSet = !!(le.supersetWithNext && i < last) || !!list[i - 1]?.supersetWithNext;
                const sets = workSets(le);
                const what = le.scheme ? SCHEME_LABEL[le.scheme] : le.mode === 'time' ? 'timed' : `${fmtReps(le.repMin, le.repMax)} reps`;
                return (
                  <li key={`${i}:${le.exerciseId}`}>
                    <div className={`reorder-row ${inSet ? 'linked' : ''}`}>
                      <button className="plan-ex" aria-label={`Swap ${name}`} onClick={() => setSwapIndex(i)}>
                        <ExerciseImage exercise={ex} />
                        <span className="grow">
                          <strong>{name}</strong>
                          <small className="muted">{inSet ? 'Superset · ' : ''}{what}</small>
                          <PartsLine exercise={ex} />
                        </span>
                      </button>
                      <span className="set-stepper" aria-label={`${sets} sets`}>
                        <button className="icon-btn" aria-label={`One less set of ${name}`} disabled={sets <= 1} onClick={() => edit(i, removeSet)}>−</button>
                        <span className="mono">{sets}</span>
                        <button className="icon-btn" aria-label={`One more set of ${name}`} onClick={() => edit(i, addSet)}>+</button>
                      </span>
                      <button className="icon-btn plain" aria-label={`Remove ${name}`} disabled={list.length <= 1}
                        onClick={() => change(removeExercise(list, i))}><XIcon /></button>
                    </div>
                  </li>
                );
              })}
            </ol>
            <div className="plan-tools">
              <button className="secondary" onClick={() => setPicking(true)}><PlusIcon />Add exercise</button>
              {list.length > 1 && <button className="secondary" onClick={() => setReordering(true)}>Order and supersets</button>}
            </div>
            {active ? (
              <p className="notice">Finish or discard {active.name} before starting another.</p>
            ) : (
              <button className="wide" disabled={busy} onClick={start}><PlayIcon />Start {plan.name}</button>
            )}
            {!saved && <button className="link small align-center" onClick={keep}>Save for later instead</button>}
          </>
        )}
      </div>
      {reordering && plan && (
        <ReorderSheet exercises={plan.exercises} byId={byId} onChange={change} onClose={() => setReordering(false)} />
      )}
      {swapIndex !== null && list[swapIndex] && (
        <ExercisePicker
          title="Swap for…"
          initialMuscle={byId.get(list[swapIndex].exerciseId)?.primaryMuscles[0] ?? ''}
          excludeId={list[swapIndex].exerciseId}
          today={list.filter((_, j) => j !== swapIndex).map((e) => exerciseName(byId, e.exerciseId))}
          onClose={() => setSwapIndex(null)}
          onPick={(ex) => { swap(swapIndex, ex); setSwapIndex(null); }}
        />
      )}
      {picking && (
        <ExercisePicker onClose={() => setPicking(false)} onPick={(ex) => { add(ex.id); setPicking(false); }} />
      )}
    </div>
  );
}
