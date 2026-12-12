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
import { beginWorkout, buildWorkout, defaultMode, historyFor, newLoggedExercise, startWorkout, withSide, type BuiltWorkout, type StartOptions } from '../logic/session';
import type { Exercise, LoggedExercise, Workout } from '../types';
import { ExerciseImage } from './ExerciseImage';
import { ExercisePicker } from './ExercisePicker';
import { CoverageNote, PartsLine } from './MuscleParts';
import { PlayIcon, PlusIcon, XIcon } from './Icons';
import { ReorderSheet } from './ReorderSheet';
import { ExerciseHistorySheet } from './ExerciseHistory';
import { countedSets } from '../logic/stats';
import { fmt, toDisplay } from '../logic/units';
import { toast } from './UndoBar';
import { clearDayDraft, daysKey, draftFor, saveDayDraft, useDayDraft } from '../logic/dayDraft';
import { saveDayToSplit } from '../logic/dayToSplit';

/**
 * Look at a workout before starting it and change it: sets, order, supersets, add or drop exercises.
 * `saved`: a saved workout, edited in place so the changes stay for next time.
 * `opts`: a split day or generated workout, built now; changes are for this session only.
 * `today`: opts is today's split day; changes are kept so Today's Start button starts them.
 */
export function PlanPreview({ saved, opts, today, onClose }: { saved?: Workout; opts?: StartOptions; today?: boolean; onClose: () => void }) {
  useBackClose(onClose);
  const navigate = useNavigate();
  const { byId, loading } = useExercises();
  const settings = useSettings();
  const finished = useFinished();
  const active = useActiveWorkout();
  const notes = useLiveQuery(async () => new Map((await db.exerciseNotes.toArray()).map((n) => [n.exerciseId, n])), []);
  const [built, setBuilt] = useState<BuiltWorkout>();
  const [plan, setPlan] = useState<Workout | undefined>(saved);
  const [reordering, setReordering] = useState(false);
  const [picking, setPicking] = useState(false);
  const [swapIndex, setSwapIndex] = useState<number | null>(null);
  const [historyOf, setHistoryOf] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const storedDraft = useDayDraft();
  const program = today ? opts?.program : undefined;
  const draft = program ? draftFor(storedDraft, program.id, opts?.day?.id, finished) : undefined;
  const [building, setBuilding] = useState(0);

  useEffect(() => {
    if (!opts || saved) return;
    // Wait for the exercise library: building without it can't fit the day or add the finisher,
    // so the preview would show fewer exercises than Start runs.
    if (loading) return;
    // Already changed today's day: carry on from those changes instead of building it again.
    if (draft && building === 0) { setBuilt({ workout: draft.workout, rotatedProgram: draft.rotatedProgram }); setPlan(draft.workout); return; }
    let live = true;
    buildWorkout(opts, byId).then((b) => { if (live) { setBuilt(b); setPlan(b.workout); } });
    return () => { live = false; };
    // Build once when opened (or after undoing changes); later edits change the plan, not the source.
  }, [building, loading]);

  const change = (exercises: LoggedExercise[]) => {
    if (!plan) return;
    const next = { ...plan, exercises };
    setPlan(next);
    if (saved) db.savedWorkouts.put(next);
    if (program && opts?.day) {
      saveDayDraft({ programId: program.id, dayId: opts.day.id, workout: next, rotatedProgram: built?.rotatedProgram, daysKey: daysKey(program) });
    }
  };

  const undoChanges = () => {
    clearDayDraft();
    setPlan(undefined);
    setBuilding((n) => n + 1);
    toast(`${opts?.day?.name ?? 'The day'} is back to the plan.`);
  };
  const edit = (i: number, f: (le: LoggedExercise) => LoggedExercise) => plan && change(plan.exercises.map((e, j) => (j === i ? f(e) : e)));

  const start = async () => {
    if (!plan) return;
    setBusy(true);
    if (saved) await startWorkout({ copyOf: plan }, byId);
    else if (built) {
      // The split changed since these edits: don't put back its old days with the rotation.
      const rotatedProgram = program && draft && draft.daysKey !== daysKey(program) ? undefined : built.rotatedProgram;
      await beginWorkout({ ...built, rotatedProgram, workout: plan });
    }
    if (program) clearDayDraft();
    navigate('/workout');
  };

  // A real day of the person's own split (not the generated catch-up): its changes can be kept for good.
  const splitDay = program && !program.builtIn && opts?.day && program.days.some((d) => d.id === opts.day!.id) ? opts.day : undefined;
  const keepInSplit = async () => {
    if (!plan || !program || !splitDay) return;
    setBusy(true);
    const ok = await saveDayToSplit(program.id, splitDay.id, plan, settings, byId);
    setBusy(false);
    if (!ok) return;
    clearDayDraft();
    toast(`${splitDay.name} changed in ${program.name}${program.shareCode ? '. Your partner gets it too' : ''}.`);
    onClose();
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

  const lastLine = (exerciseId: string) => {
    const last = historyFor(exerciseId, finished ?? [])[0];
    const sets = last ? countedSets(last.sets) : [];
    if (!sets.length) return '';
    const timed = last.mode === 'time';
    return sets.map((x) => (x.weight ? `${fmt(toDisplay(x.weight, settings.units))}×${x.reps}` : `${x.reps}${timed ? 's' : ''}`)).join(', ');
  };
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
              {saved ? 'Changes are saved for next time.' : today ? 'Changes are kept for Start on Today.' : 'Changes are for this workout only.'} Tap an exercise to swap it.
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
                    {lastLine(le.exerciseId) && (
                      <button className="last-link plan-last" onClick={() => setHistoryOf(le.exerciseId)} aria-label={`History of ${name}`}>
                        Last: {lastLine(le.exerciseId)} · History
                      </button>
                    )}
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
            {today && draft && splitDay && (
              <button className="link small align-center" disabled={busy} onClick={keepInSplit}>Keep these changes in {program!.name}</button>
            )}
            {today
              ? draft && <button className="link small align-center" onClick={undoChanges}>Undo my changes</button>
              : !saved && <button className="link small align-center" onClick={keep}>Save for later instead</button>}
          </>
        )}
      </div>
      {historyOf && <ExerciseHistorySheet exerciseId={historyOf} onClose={() => setHistoryOf(null)} />}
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
