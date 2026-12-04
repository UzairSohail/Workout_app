import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { cloudAvailable } from '../sync/config';
import { ShareWorkout } from '../components/ShareWorkout';
import { ReorderSheet } from '../components/ReorderSheet';
import { moveExercise } from '../logic/reorder';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, saveForLater } from '../db';
import { ExerciseImage } from '../components/ExerciseImage';
import { ExercisePicker } from '../components/ExercisePicker';
import { NumInput } from '../components/NumInput';
import { RestTimer, startRest, stopRest } from '../components/RestTimer';
import { saveExerciseNote, StickyNote } from '../components/ExerciseNote';
import { SetTimer } from '../components/SetTimer';
import { toast as showToast } from '../components/UndoBar';
import { exerciseName, useExercises } from '../exercises';
import { fmtDuration, fmtReps, fmtSecs } from '../format';
import { useActiveWorkout, useFinished, useSettings } from '../hooks';
import { defaultMode, finishWorkout, historyFor, newLoggedExercise, suggestionFor, withSide, withWarmups } from '../logic/session';
import { plateText } from '../logic/plates';
import { setReps, setWeight } from '../logic/carrySets';
import { workoutCalories } from '../logic/calories';
import { freshAlternatives, isStale } from '../logic/variety';
import { wantsWarmup } from '../logic/warmup';
import { SCHEME_LABEL } from '../logic/schemes';
import { countedSets, recordsFor, sessionPrs, type PrKind } from '../logic/stats';
import { fmt, fromDisplay, toDisplay } from '../logic/units';
import { ArrowDown, ArrowRight, ArrowUp, CheckIcon, ChevronDown, ClipboardIcon, MoreIcon, NoteIcon, PlusIcon, ShuffleIcon, SparkIcon, SwapIcon, TargetIcon, TrophyIcon } from '../components/Icons';
import { coachOn, withAi } from '../logic/coach';
import { exerciseParts, workoutCoverage } from '../logic/workoutCoverage';
import { tuneWorkout } from '../logic/coachTune';
import type { Exercise, ExerciseNote, Feel, LoggedExercise, LogMode, SetType, Workout } from '../types';

const TYPE_LABEL: Record<SetType, string> = { warmup: 'W', working: '', drop: 'D' };
const NEXT_TYPE: Record<SetType, SetType> = { working: 'warmup', warmup: 'drop', drop: 'working' };
const complete = (e: LoggedExercise) => e.sets.length > 0 && e.sets.every((x) => x.done);
const FEEL_LABEL: Record<Feel, string> = { easy: 'Easy', ok: 'OK', hard: 'Hard' };
const PR_LABEL: Record<PrKind, string> = { weight: 'Heaviest', e1rm: 'Best 1RM', reps: 'Most reps' };

function useWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<typeof lock> } };
    const req = async () => {
      try {
        if (document.visibilityState === 'visible') lock = (await nav.wakeLock?.request('screen')) ?? null;
      } catch {
        /* denied or unsupported */
      }
    };
    req();
    document.addEventListener('visibilitychange', req);
    return () => {
      document.removeEventListener('visibilitychange', req);
      lock?.release().catch(() => {});
    };
  }, [enabled]);
}

/** Which parts of which muscles this exercise trains: the main ones first, then the ones it helps. */
function ExerciseParts({ exercise }: { exercise: Exercise | undefined }) {
  const { main, also } = exerciseParts(exercise);
  if (!main.length) return null;
  return (
    <span className="ex-parts">
      <TargetIcon />
      <span><b>{main.join(' · ')}</b>{also.length > 0 && <span className="muted"> · also {also.map((x) => x.charAt(0).toLowerCase() + x.slice(1)).join(', ')}</span>}</span>
    </span>
  );
}

/** A note at the top of the workout: what it trains and what it leaves for another day. */
function CoverageNote({ exercises }: { exercises: (Exercise | undefined)[] }) {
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

function Elapsed({ since }: { since: number }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);
  return <>{fmtDuration(Date.now() - since)}</>;
}

function useWorkoutToEdit(id: string | undefined) {
  return useLiveQuery(async () => (id ? (await db.workouts.get(id)) ?? null : undefined), [id]);
}

const toLocalInput = (t: number) => {
  const d = new Date(t);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

/** Logs the workout in progress, or edits a finished one when the route has an :id. */
export function WorkoutPage() {
  const { id: editId } = useParams();
  const editing = !!editId;
  const active = useActiveWorkout();
  const edited = useWorkoutToEdit(editId);
  const stored = editing ? edited : active;
  const allFinished = useFinished();
  const [w, setW] = useState<Workout | null>(null);
  // Records and suggestions only look at workouts before this one.
  const finished = useMemo(
    () => (w && allFinished ? allFinished.filter((x) => x.id !== w.id && x.startedAt < w.startedAt) : allFinished),
    [allFinished, w?.id, w?.startedAt],
  );
  const settings = useSettings();
  const { all, byId } = useExercises();
  const navigate = useNavigate();
  const [sharing, setSharing] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [picker, setPicker] = useState(false);
  /** Index of the exercise a new superset partner goes after. */
  const [supersetAfter, setSupersetAfter] = useState<number | null>(null);
  const [swapIndex, setSwapIndex] = useState<number | null>(null);
  const [noteFor, setNoteFor] = useState<number | null>(null);
  /** Exercises the user opened or closed by hand, keyed by position and id so a reorder forgets them. */
  const [openOverride, setOpenOverride] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<{ id: number; title: string; detail: string } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);
  const celebrate = (title: string, detail: string) => {
    setToast({ id: Date.now(), title, detail });
    navigator.vibrate?.([80, 60, 80, 60, 200]);
  };
  const notes = useLiveQuery(
    async () => new Map<string, ExerciseNote>((await db.exerciseNotes.toArray()).map((n) => [n.exerciseId, n])),
    [],
  ) ?? new Map<string, ExerciseNote>();
  const modeFor = (id: string) => defaultMode(byId.get(id), notes.get(id)?.mode);
  const sided = (le: LoggedExercise) => withSide(le, byId.get(le.exerciseId), notes.get(le.exerciseId)?.perSide);
  /** Exercise whose backup is being picked. */
  const [backupFor, setBackupFor] = useState<number | null>(null);
  useWakeLock(!editing);

  // Take the stored workout when it opens, and again when it changes from outside this screen (a partner's edit to a shared workout).
  const seenStored = useRef('');
  useEffect(() => {
    if (!stored) return;
    const now = JSON.stringify(stored);
    if (!w || w.id !== stored.id || (now !== seenStored.current && now !== JSON.stringify(w))) setW(structuredClone(stored));
    seenStored.current = now;
  }, [stored, w]);

  // With a Gemini key, fine-tune today's weights once when the workout opens (the rules stay as the fallback).
  const workoutId = !editing && w ? w.id : undefined;
  useEffect(() => {
    if (!workoutId || !byId.size || !coachOn()) return;
    tuneWorkout(workoutId, byId).then(async (n) => {
      if (!n) return;
      const fresh = await db.workouts.get(workoutId);
      if (fresh) setW(structuredClone(fresh));
      showToast(`Coach tuned ${n} weight${n === 1 ? '' : 's'} for today from how your last sessions went`);
    }).catch(() => { /* keep the usual suggestions */ });
  }, [workoutId, byId.size > 0]);

  const units = settings.units;

  const prev = useMemo(() => {
    const m = new Map<string, { records: ReturnType<typeof recordsFor>; history: LoggedExercise[] }>();
    if (!w || !finished) return m;
    for (const e of w.exercises) {
      if (m.has(e.exerciseId)) continue;
      m.set(e.exerciseId, {
        records: recordsFor(e.exerciseId, finished),
        history: historyFor(e.exerciseId, finished, w.id),
      });
    }
    return m;
  }, [w, finished]);

  if (stored === undefined) return <p className="muted">Loading…</p>;
  if (stored === null && !w) {
    if (editing) return <p>Workout not found. <Link to="/history">Back to history</Link></p>;
    return (
      <section className="card">
        <h2>No workout in progress</h2>
        <Link className="button wide" to="/">Go to Today</Link>
      </section>
    );
  }
  if (!w) return null;

  const save = (next: Workout) => {
    setW(next);
    db.workouts.put(next);
  };
  const mutate = (fn: (d: Workout) => void) => {
    const next = structuredClone(w);
    fn(next);
    save(next);
  };

  /** Removes an exercise straight away; Undo puts it back where it was. */
  const removeExercise = (i: number) => {
    const removed = w.exercises[i];
    mutate((d) => { d.exercises.splice(i, 1); });
    showToast(`Removed ${exerciseName(byId, removed.exerciseId)}`, async () => {
      const cur = await db.workouts.get(w.id);
      if (!cur) return;
      const next = structuredClone(cur);
      next.exercises.splice(Math.min(i, next.exercises.length), 0, removed);
      save(next);
    });
  };

  const finish = async () => {
    if (!w.exercises.some((e) => e.sets.some((s) => s.done))) {
      if (w.exercises.length && confirm('Nothing was logged yet. Save this workout to do later?')) await saveLater();
      else await discard();
      return;
    }
    const pending = w.exercises.some((e) => e.sets.some((s) => !s.done));
    if (pending && !confirm('Some sets are not ticked off. Unticked sets will be dropped. Finish anyway?')) return;
    stopRest();
    await finishWorkout(w);
    navigate(`/history/${w.id}?done=1`, { replace: true });
  };

  const saveEdit = async () => {
    // Drop sets left empty while editing, and exercises with nothing logged.
    const exercises = w.exercises
      .map((e) => ({ ...e, sets: e.sets.filter((x) => x.done || x.reps != null).map((x) => ({ ...x, done: x.reps != null })) }))
      .filter((e) => e.sets.length > 0);
    await db.workouts.put({ ...w, exercises });
    navigate(`/history/${w.id}`, { replace: true });
  };

  /** Replaces exercise `i`, keeping any sets already done under the old one. */
  const swapTo = (i: number, ex: Exercise, asBackup = false) => mutate((d) => {
    const old = d.exercises[i];
    const done = old.sets.filter((x) => x.done);
    const todo = old.sets.filter((x) => !x.done && x.type !== 'warmup').length || 1;
    // Keep anything already logged; fresh sets for the rest, weighted from the new exercise's history.
    const mode = modeFor(ex.id);
    const [repMin, repMax] = old.mode === 'time' && mode === 'reps' ? [8, 12] : [old.repMin, old.repMax];
    const fresh = newLoggedExercise(ex.id, done.length ? todo : old.sets.filter((x) => x.type !== 'warmup').length || 3,
      repMin, repMax, old.rest, finished ?? [], byId, settings, mode);
    if (old.supersetWithNext) fresh.supersetWithNext = true;
    const next = sided(fresh);
    // Remember the planned exercise so the backup can switch back while nothing is logged.
    if (asBackup) next.backupFor = old.exerciseId;
    d.exercises[i] = done.length
      ? { ...old, sets: done }
      : { ...next, note: undefined };
    if (done.length) d.exercises.splice(i + 1, 0, next);
  });

  /** Keeps the plan for another day. With nothing logged yet, also closes this workout. */
  const saveLater = async () => {
    const replaced = await saveForLater(w);
    const started = w.exercises.some((e) => e.sets.some((s) => s.done));
    if (started) {
      showToast(`${replaced ? 'Updated' : 'Saved'} "${w.name.trim() || 'My workout'}" for later, in More ways on Today. Keep going!`);
      return;
    }
    stopRest();
    await db.workouts.delete(w.id);
    navigate('/', { replace: true });
    showToast(`${replaced ? 'Updated' : 'Saved'} "${w.name.trim() || 'My workout'}". Find it in More ways on Today.`);
  };

  /** Throws the workout away at once; Undo brings it back and reopens it. */
  const discard = async () => {
    stopRest();
    const copy = structuredClone(w);
    await db.workouts.delete(w.id);
    navigate('/', { replace: true });
    showToast('Workout discarded', async () => {
      await db.workouts.put(copy);
      navigate('/workout');
    });
  };

  // Supersets open and close together; the first unfinished one is the one you're on.
  const group: number[] = [];
  w.exercises.forEach((_, i) => { group[i] = i > 0 && w.exercises[i - 1].supersetWithNext ? group[i - 1] : i; });
  const current = w.exercises.findIndex((e) => !complete(e));
  const currentGroup = current >= 0 ? group[current] : -1;

  return (
    <>
      <header className="page-head sticky">
        <div className="section-head">
          {editing ? (
            <Link className="icon-btn button" to={`/history/${w.id}`} aria-label="Back without saving"><ChevronDown /></Link>
          ) : (
            <Link className="icon-btn button" to="/" aria-label="Minimise workout"><ChevronDown /></Link>
          )}
          <div className="grow" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <input className="title-input" aria-label="Workout name" value={w.name} onChange={(e) => mutate((d) => { d.name = e.target.value; })} />
            {!editing && <span className="workout-meta"><Elapsed since={w.startedAt} /><span className="kcal" aria-label="Calories burned">{workoutCalories(w, byId, settings, finished)} kcal</span></span>}
          </div>
          <div className="row tight">
            {!editing && (
              <details className="menu">
                <summary aria-label="Workout options"><MoreIcon /></summary>
                <div>
                  {w.exercises.length > 1 && <button className="ghost" onClick={(ev) => { ev.currentTarget.closest('details')?.removeAttribute('open'); setReordering(true); }}>Reorder and supersets</button>}
                  {w.exercises.length > 0 && <button className="ghost" onClick={(ev) => { ev.currentTarget.closest('details')?.removeAttribute('open'); saveLater(); }}>Save for later</button>}
                  {cloudAvailable && w.exercises.length > 0 && <button className="ghost" onClick={(ev) => { ev.currentTarget.closest('details')?.removeAttribute('open'); setSharing(true); }}>Share this workout</button>}
                  {w.programId && cloudAvailable && <button className="ghost" onClick={() => navigate(`/programs/${w.programId}?share=1`)}>Share this split</button>}
                  <button className="ghost danger" onClick={(ev) => { ev.currentTarget.closest('details')?.removeAttribute('open'); discard(); }}>Discard workout</button>
                </div>
              </details>
            )}
            <button className="pill-btn" style={{ background: 'var(--accent)', color: 'var(--accent-ink)', fontWeight: 600 }} onClick={editing ? saveEdit : finish}>{editing ? 'Save' : 'Finish'}</button>
          </div>
        </div>
        {editing ? (
          <div className="row">
            <label className="mini-field"><span>Started</span>
              <input type="datetime-local" value={toLocalInput(w.startedAt)} onChange={(e) => {
                const t = new Date(e.target.value).getTime();
                if (Number.isNaN(t)) return;
                mutate((d) => {
                  const len = (d.finishedAt ?? d.startedAt) - d.startedAt;
                  d.startedAt = t;
                  d.finishedAt = t + len;
                });
              }} />
            </label>
            <label className="mini-field"><span>Minutes</span>
              <NumInput value={Math.round(((w.finishedAt ?? w.startedAt) - w.startedAt) / 60000)}
                onChange={(v) => v != null && mutate((d) => { d.finishedAt = d.startedAt + v * 60000; })} />
            </label>
          </div>
        ) : w.exercises.length > 0 && (
          <div className="progress-segs" role="progressbar" aria-label="Exercises done"
            aria-valuemin={0} aria-valuemax={w.exercises.length} aria-valuenow={w.exercises.filter(complete).length}>
            {w.exercises.map((e, i) => {
              const done = e.sets.filter((x) => x.done).length;
              return <span key={i}><i style={{ width: `${e.sets.length ? (done / e.sets.length) * 100 : 0}%` }} /></span>;
            })}
          </div>
        )}
      </header>

      {w.exercises.length > 0 && <CoverageNote exercises={w.exercises.map((e) => byId.get(e.exerciseId))} />}

      {w.exercises.map((le, ei) => {
        const ex = byId.get(le.exerciseId);
        const key = `${ei}:${le.exerciseId}`;
        const open = editing || (openOverride[key] ?? group[ei] === currentGroup);
        const setOpen = (v: boolean) => setOpenOverride((o) => ({ ...o, [key]: v }));
        if (!open) {
          const done = le.sets.filter((x) => x.done).length;
          const all = complete(le);
          const rowSuperset = (le.supersetWithNext && ei < w.exercises.length - 1) || w.exercises[ei - 1]?.supersetWithNext;
          const askFeel = all && !editing && le.mode !== 'time' && !le.scheme;
          const row = (
            <button key={ei} className={`ex-row ${all ? 'complete' : ''} ${rowSuperset ? (w.exercises[ei - 1]?.supersetWithNext ? 'superset-cont' : 'superset-start') : ''}`}
              onClick={() => setOpen(true)} aria-label={`Open ${exerciseName(byId, le.exerciseId)}`}>
              <ExerciseImage exercise={ex} />
              <span className="grow">
                {rowSuperset && !w.exercises[ei - 1]?.supersetWithNext && <span className="superset-tag">Superset · back to back</span>}
                <strong>{exerciseName(byId, le.exerciseId)}</strong>
                <small className="muted">{le.scheme ? SCHEME_LABEL[le.scheme] : `${le.sets.filter((x) => x.type !== 'warmup').length} × ${fmtReps(le.repMin, le.repMax)}${le.mode === 'time' ? ' sec' : ''}${le.perSide ? ' per side' : ''}`}</small>
                {exerciseParts(ex).main.length > 0 && <small className="ex-row-parts">{exerciseParts(ex).main.join(' · ')}</small>}
              </span>
              <span className="ex-count">{all ? <><CheckIcon />{le.feel ? FEEL_LABEL[le.feel] : 'Done'}</> : `${done}/${le.sets.length}`}</span>
            </button>
          );
          if (!askFeel || le.feel) return row;
          return (
            <div key={ei} className="ex-row-wrap">
              {row}
              <div className="feel-ask" role="group" aria-label={`How did ${exerciseName(byId, le.exerciseId)} feel?`}>
                <span className="muted small">How did it feel?</span>
                {(['easy', 'ok', 'hard'] as Feel[]).map((f) => (
                  <button key={f} className="pill-btn" onClick={() => mutate((d) => { d.exercises[ei].feel = f; })}>{FEEL_LABEL[f]}</button>
                ))}
              </div>
            </div>
          );
        }
        const info = prev.get(le.exerciseId);
        const last = info?.history[0];
        const timed = le.mode === 'time';
        const lastTop = last ? Math.max(0, ...countedSets(last.sets).map((x) => x.weight)) : null;
        const rule = finished && !le.scheme && !timed && !le.deload ? suggestionFor(le, finished, byId, settings, w.id) : null;
        const s = rule ? withAi(rule, le, lastTop) : null;
        /** Drops Gemini's target and goes back to the rule's weight for sets not done yet. */
        const useRule = () => rule && mutate((d) => {
          const e = d.exercises[ei];
          for (const x of e.sets) if (!x.done && x.type !== 'warmup' && x.weight === e.ai?.weight) x.weight = rule.weight;
          delete e.ai;
        });
        const note = notes.get(le.exerciseId)?.note ?? '';
        const perSide = !!le.perSide;
        const sideWord = perSide ? ' per side' : '';
        // Planned backup for when the machine is taken, or the way back to the planned exercise.
        const untouched = !editing && !le.sets.some((x) => x.done);
        const backupId = notes.get(le.exerciseId)?.backupId;
        const backup = backupId && backupId !== le.exerciseId ? byId.get(backupId) : undefined;
        const original = le.backupFor ? byId.get(le.backupFor) : undefined;
        const setPerSide = (v: boolean) => {
          saveExerciseNote(le.exerciseId, { perSide: v });
          mutate((d) => { d.exercises[ei].perSide = v || undefined; });
        };
        const inSuperset = !!le.supersetWithNext && ei < w.exercises.length - 1;
        const afterSuperset = !!w.exercises[ei - 1]?.supersetWithNext;
        const nextSet = le.sets.findIndex((x) => !x.done);
        const plateSet = ex?.equipment === 'barbell' && !timed ? le.sets[nextSet] : undefined;
        // Same lift every time this muscle was trained lately: offer a change before the first set.
        const ideas = !editing && ex && finished && !le.sets.some((x) => x.done) && isStale(ex, finished, byId)
          ? freshAlternatives(ex, all, finished, settings.missingEquipment, 2)
          : [];
        const fmtLast = (x: { weight: number; reps: number }) =>
          timed ? (x.weight ? `${fmt(toDisplay(x.weight, units))}×${fmtSecs(x.reps)}` : fmtSecs(x.reps)) : `${fmt(toDisplay(x.weight, units))}×${x.reps}`;
        const hasHistory = (info?.history.length ?? 0) > 0;
        const lastSets = last ? countedSets(last.sets) : [];
        const prsBySet = info ? sessionPrs(le.sets, info.records, hasHistory) : [];
        const markDone = (si: number, reps?: number) => {
          const x = { ...le.sets[si], done: true };
          if (!editing) x.doneAt = Date.now();
          if (reps != null) x.reps = reps;
          if (x.reps == null) x.reps = x.target ?? s?.reps ?? (timed ? le.repMax : le.repMin);
          if (x.weight == null && s?.weight != null) x.weight = s.weight;
          mutate((d) => { d.exercises[ei].sets[si] = x; });
          if (!editing && info) {
            const sets = le.sets.map((y, j) => (j === si ? x : y));
            const prs = (sessionPrs(sets, info.records, hasHistory)[si] ?? []).filter((p) => !timed || p === 'reps');
            if (prs.length) {
              const what = timed ? fmtSecs(x.reps ?? 0) : x.weight ? `${fmt(toDisplay(x.weight, units))} ${units} × ${x.reps}` : `${x.reps} reps`;
              celebrate(`${exerciseName(byId, le.exerciseId)}: ${what}`, timed ? 'Longest hold' : prs.map((p) => PR_LABEL[p]).join(' · '));
            }
          }
          // In a superset, go straight to the next exercise; rest after the last one.
          if (!editing && !inSuperset) startRest(le.sets[si].type === 'warmup' ? Math.min(60, le.rest) : le.rest);
        };
        const setMode = (mode: LogMode) => {
          saveExerciseNote(le.exerciseId, { mode });
          mutate((d) => {
            const e = d.exercises[ei];
            e.mode = mode;
            if (mode === 'time' && e.repMax < 20) { e.repMin = 30; e.repMax = 60; }
            if (mode === 'reps' && e.repMin >= 20) { e.repMin = 8; e.repMax = 12; }
          });
        };
        const switchMode = (mode: LogMode) => {
          // Logged numbers would change meaning (10 reps → 10 sec), so check first.
          if (le.sets.some((x) => x.done) && !confirm(`Switch to ${mode === 'time' ? 'time' : 'reps'}? Sets you already ticked will count as ${mode === 'time' ? 'seconds' : 'reps'}.`)) return;
          setMode(mode);
        };
        let workingIndex = 0;
        return (
          <section key={ei} className={`card exercise ${inSuperset ? 'superset-start' : ''} ${afterSuperset ? 'superset-cont' : ''}`}>
            {inSuperset && !afterSuperset && <span className="superset-tag">Superset</span>}
            <div className="exercise-head">
              <Link to={`/exercises/${le.exerciseId}`}><ExerciseImage exercise={ex} /></Link>
              <div className="grow">
                {editing ? <strong>{exerciseName(byId, le.exerciseId)}</strong> : (
                  <button className="link ex-title" onClick={() => setOpen(false)} aria-label={`Collapse ${exerciseName(byId, le.exerciseId)}`}>{exerciseName(byId, le.exerciseId)}</button>
                )}
                <small className="muted">
                  {le.scheme ? SCHEME_LABEL[le.scheme] : timed ? `Target ${fmtReps(le.repMin, le.repMax)} sec${sideWord}` : `Target ${fmtReps(le.repMin, le.repMax)} reps${sideWord}`}
                  {last && <> · Last: {countedSets(last.sets).map(fmtLast).join(', ')}</>}
                </small>
              </div>
              {!editing && !le.sets.some((x) => x.done) && (
                <button className="ghost swap-btn" aria-label="Swap exercise" title="Swap exercise" onClick={() => setSwapIndex(ei)}><SwapIcon /></button>
              )}
              <details className="menu">
                <summary aria-label="Exercise options"><MoreIcon /></summary>
                <div>
                  <button className="ghost" onClick={(ev) => { ev.currentTarget.closest('details')?.removeAttribute('open'); setSwapIndex(ei); }}>Swap exercise</button>
                  <button className="ghost" onClick={(ev) => { ev.currentTarget.closest('details')?.removeAttribute('open'); setBackupFor(ei); }}>{backup ? `Change backup (${backup.name})` : 'Set a backup exercise'}</button>
                  {backup && (
                    <button className="ghost" onClick={(ev) => { ev.currentTarget.closest('details')?.removeAttribute('open'); saveExerciseNote(le.exerciseId, { backupId: undefined }); }}>Remove backup</button>
                  )}
                  <button className="ghost" onClick={(ev) => { ev.currentTarget.closest('details')?.removeAttribute('open'); setNoteFor(ei); }}>{note ? 'Edit note' : 'Add note'}</button>
                  <button className="ghost" onClick={(ev) => { ev.currentTarget.closest('details')?.removeAttribute('open'); setPerSide(!perSide); }}>
                    {perSide ? `Count ${timed ? 'time' : 'reps'} for both sides together` : `Count ${timed ? 'time' : 'reps'} per side`}
                  </button>
                  <Link className="button ghost" to={`/exercises/${le.exerciseId}`}>Exercise info and muscles</Link>
                  {!le.scheme && (
                    <button className="ghost" onClick={(ev) => { ev.currentTarget.closest('details')?.removeAttribute('open'); switchMode(timed ? 'reps' : 'time'); }}>
                      {timed ? 'Count reps instead of time' : 'Count time instead of reps'}
                    </button>
                  )}
                  {!le.supersetWithNext && (
                    <button className="ghost" onClick={(ev) => { ev.currentTarget.closest('details')?.removeAttribute('open'); setSupersetAfter(ei); }}>Add a superset exercise</button>
                  )}
                  {ei < w.exercises.length - 1 && (
                    <button className="ghost" onClick={(ev) => { ev.currentTarget.closest('details')?.removeAttribute('open'); mutate((d) => { d.exercises[ei].supersetWithNext = !le.supersetWithNext || undefined; }); }}>
                      {le.supersetWithNext ? 'Unlink superset' : 'Superset with next'}
                    </button>
                  )}
                  {wantsWarmup(ex, true) && !le.sets.some((x) => x.type === 'warmup') && (
                    <button className="ghost" disabled={!le.sets.some((x) => x.weight)} onClick={(ev) => {
                      ev.currentTarget.closest('details')?.removeAttribute('open');
                      mutate((d) => { d.exercises[ei] = withWarmups(d.exercises[ei], ex, true, settings); });
                    }}>Add warm-up sets</button>
                  )}
                  <button className="ghost" onClick={(ev) => { ev.currentTarget.closest('details')?.removeAttribute('open'); setReordering(true); }}>Reorder and supersets</button>
                  <button className="ghost" disabled={ei === 0} onClick={() => mutate((d) => { d.exercises = moveExercise(d.exercises, ei, -1); })}>Move up</button>
                  <button className="ghost" disabled={ei === w.exercises.length - 1} onClick={() => mutate((d) => { d.exercises = moveExercise(d.exercises, ei, 1); })}>Move down</button>
                  <button className="ghost danger" onClick={(ev) => { ev.currentTarget.closest('details')?.removeAttribute('open'); removeExercise(ei); }}>Remove</button>
                </div>
              </details>
            </div>

            <ExerciseParts exercise={ex} />
            {untouched && (backup || original) && (
              <div className="backup-line">
                {backup && <button className="chip" onClick={() => swapTo(ei, backup, true)}><SwapIcon />Taken? Use {backup.name}</button>}
                {original && original.id !== backup?.id && <button className="chip" onClick={() => swapTo(ei, original)}><SwapIcon />Back to {original.name}</button>}
              </div>
            )}
            {s && (
              <div className={`suggestion ${s.kind}`}>
                <span className="sug-icon">{s.ai ? <SparkIcon /> : s.kind === 'increase' ? <ArrowUp /> : s.kind === 'deload' ? <ArrowDown /> : <ArrowRight />}</span>
                <span className="sug-text">
                  {s.ai ? <>Coach: {s.weight != null ? `${fmt(toDisplay(s.weight, units))} ${units} × ${s.reps}. ` : ''}{s.message}{' '}
                    {!le.sets.some((x) => x.done) && <button className="link small" onClick={useRule}>Use the usual rule</button>}</> : s.message}
                </span>
              </div>
            )}
            {le.scheme && le.note && <div className="suggestion program"><span className="sug-icon"><ClipboardIcon /></span><span className="sug-text">{le.note}</span></div>}
            {le.focus && <div className="suggestion"><span className="sug-icon"><TargetIcon /></span><span className="sug-text">{le.focus}</span></div>}
            {ideas.length > 0 && (
              <div className="suggestion variety">
                <span className="row" style={{ gap: 10, flexWrap: 'nowrap', alignItems: 'flex-start' }}><span className="sug-icon"><ShuffleIcon /></span><span className="sug-text">You've done this the last 4 times you trained {ex!.primaryMuscles[0]}. Mix it up with:</span></span>
                <div className="chips">
                  {ideas.map((alt) => <button key={alt.id} className="chip" onClick={() => swapTo(ei, alt)}>{alt.name}</button>)}
                </div>
              </div>
            )}
            <StickyNote exerciseId={le.exerciseId} note={note} editing={noteFor === ei} setEditing={(v) => setNoteFor(v ? ei : null)} />

            <div className="sets">
              <div className="set-row head">
                <span>Set</span><span>Previous</span><span>{units}</span><span>{timed ? 'Sec' : 'Reps'}{perSide && <small className="per-side">/side</small>}</span><span />
              </div>
              {le.sets.map((set, si) => {
                const label = TYPE_LABEL[set.type] || String(++workingIndex);
                const before = set.type === 'warmup' ? undefined : lastSets[TYPE_LABEL[set.type] ? workingIndex : workingIndex - 1];
                // A timed set's only meaningful record is the longest hold.
                const prs = (prsBySet[si] ?? []).filter((p) => !timed || p === 'reps');
                return (
                  <div key={si} className={`set-row ${set.done ? 'done' : ''}`}>
                    <button className={`set-type ${set.type}`} title="Tap to change: working / warm-up / drop set"
                      onClick={() => mutate((d) => { d.exercises[ei].sets[si].type = NEXT_TYPE[set.type]; })}>
                      {label}
                    </button>
                    <span className="set-prev">{before ? fmtLast(before) : '–'}</span>
                    <NumInput
                      decimal ariaLabel={`Set ${si + 1} weight`}
                      value={set.weight == null ? null : toDisplay(set.weight, units)}
                      placeholder={s?.weight != null ? fmt(toDisplay(s.weight, units)) : '0'}
                      // Carries the new weight to later untouched sets that had the same value.
                      onChange={(v) => mutate((d) => { setWeight(d.exercises[ei].sets, si, v == null ? null : fromDisplay(v, units)); })}
                    />
                    <NumInput
                      ariaLabel={`Set ${si + 1} ${timed ? 'seconds' : 'reps'}`}
                      value={set.reps}
                      placeholder={set.target != null ? `${set.target}${set.amrap ? '+' : ''}` : String(s?.reps ?? (timed ? le.repMax : le.repMin))}
                      // Same carry-over for reps (or seconds).
                      onChange={(v) => mutate((d) => { setReps(d.exercises[ei].sets, si, v); })}
                    />
                    <button
                      className={`check ${set.done ? 'on' : ''}`}
                      aria-label={set.done ? 'Mark set not done' : 'Mark set done'}
                      onClick={() => (set.done ? mutate((d) => { d.exercises[ei].sets[si].done = false; }) : markDone(si))}
                    ><CheckIcon /></button>
                    {prs.length > 0 && <span className="pr-badge"><TrophyIcon />{prs.map((p) => (timed ? 'Longest' : PR_LABEL[p])).join(' · ')}</span>}
                  </div>
                );
              })}
            </div>
            {timed && !editing && nextSet >= 0 && (
              <SetTimer key={nextSet} id={`${w.id}:${ei}:${nextSet}`} label={`set ${nextSet + 1}`} target={le.sets[nextSet].reps ?? le.repMax} onStop={(sec) => markDone(nextSet, sec)} />
            )}
            <div className="ex-tools">
              <span className="plates">
                {plateSet?.weight != null && plateSet.weight > 0 ? `${fmt(toDisplay(plateSet.weight, units))} ${units} · ${plateText(toDisplay(plateSet.weight, units), units)}` : ''}
              </span>
              <div className="row tight" style={{ gap: 6 }}>
                {le.sets.length > 1 && (
                  <button className="pill-btn ghost" aria-label="Remove last set" onClick={() => mutate((d) => { d.exercises[ei].sets.pop(); })}>− Set</button>
                )}
                <button className="pill-btn" onClick={() => mutate((d) => {
                  const sets = d.exercises[ei].sets;
                  const lastSet = sets[sets.length - 1];
                  sets.push({ weight: lastSet?.weight ?? s?.weight ?? null, reps: null, type: 'working', done: false });
                })}><PlusIcon />Set</button>
                {!note && noteFor !== ei && (
                  <button className="pill-btn icon-only" aria-label="Add a note" style={{ width: 38, padding: 0 }} onClick={() => setNoteFor(ei)}><NoteIcon /></button>
                )}
              </div>
            </div>
          </section>
        );
      })}

      <button className="wide dashed" onClick={() => setPicker(true)}><PlusIcon />Add exercise</button>
      <details className="peek" open={!!w.notes}>
        <summary className="muted small">Workout notes</summary>
        <textarea placeholder="How did it go?" value={w.notes ?? ''} onChange={(e) => mutate((d) => { d.notes = e.target.value; })} />
      </details>
      {!editing && current < 0 && w.exercises.length > 0 && (
        <button className="wide" onClick={finish}>Finish workout</button>
      )}

      {!editing && <RestTimer />}
      {toast && (
        <div key={toast.id} className="pr-toast" role="status" onClick={() => setToast(null)}>
          <span className="pr-toast-icon" aria-hidden><TrophyIcon /></span>
          <span>
            <strong>New PR! {toast.detail}</strong>
            <small>{toast.title}</small>
          </span>
        </div>
      )}

      {swapIndex !== null && w.exercises[swapIndex] && (
        <ExercisePicker
          title="Swap for…"
          initialMuscle={byId.get(w.exercises[swapIndex].exerciseId)?.primaryMuscles[0] ?? ''}
          excludeId={w.exercises[swapIndex].exerciseId}
          today={w.exercises.filter((_, i) => i !== swapIndex).map((e) => exerciseName(byId, e.exerciseId))}
          lastTime={(() => {
            const h = prev.get(w.exercises[swapIndex].exerciseId)?.history[0];
            return h ? countedSets(h.sets).map((x) => (x.weight ? `${fmt(toDisplay(x.weight, units))}×${x.reps}` : `${x.reps} reps`)).join(', ') + ` (${units})` : '';
          })()}
          onClose={() => setSwapIndex(null)}
          onPick={(ex) => {
            swapTo(swapIndex, ex);
            setSwapIndex(null);
          }}
        />
      )}

      {backupFor !== null && w.exercises[backupFor] && (
        <ExercisePicker
          title={`Backup for ${exerciseName(byId, w.exercises[backupFor].exerciseId)}`}
          initialMuscle={byId.get(w.exercises[backupFor].exerciseId)?.primaryMuscles[0] ?? ''}
          excludeId={w.exercises[backupFor].exerciseId}
          onClose={() => setBackupFor(null)}
          onPick={(ex) => {
            saveExerciseNote(w.exercises[backupFor].exerciseId, { backupId: ex.id });
            showToast(`${ex.name} is now the backup for ${exerciseName(byId, w.exercises[backupFor].exerciseId)}`);
            setBackupFor(null);
          }}
        />
      )}

      {supersetAfter !== null && w.exercises[supersetAfter] && (
        <ExercisePicker
          title="Superset with…"
          onClose={() => setSupersetAfter(null)}
          onPick={(ex) => {
            mutate((d) => {
              const prev = d.exercises[supersetAfter];
              const next = newLoggedExercise(ex.id, prev.sets.filter((x) => x.type !== 'warmup').length || 3, 8, 12, prev.rest,
                finished ?? [], byId, settings, modeFor(ex.id));
              // Keep the chain intact when inserting into the middle of an existing superset.
              if (prev.supersetWithNext) next.supersetWithNext = true;
              prev.supersetWithNext = true;
              d.exercises.splice(supersetAfter + 1, 0, sided(next));
            });
            setSupersetAfter(null);
          }}
        />
      )}

      {reordering && (
        <ReorderSheet exercises={w.exercises} byId={byId} onClose={() => setReordering(false)}
          onChange={(next) => mutate((d) => { d.exercises = next; })} />
      )}
      {sharing && <ShareWorkout workout={w} onClose={() => setSharing(false)} />}
      {picker && (
        <ExercisePicker
          onClose={() => setPicker(false)}
          onPick={(ex) => {
            mutate((d) => {
              d.exercises.push(sided(newLoggedExercise(ex.id, 3, 8, 12, settings.defaultRest, finished ?? [], byId, settings, modeFor(ex.id))));
            });
            setPicker(false);
          }}
        />
      )}
    </>
  );
}
