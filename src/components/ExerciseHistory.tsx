import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useBackClose } from '../backButton';
import { exerciseName, useExercises } from '../exercises';
import { fmtDate, fmtSecs } from '../format';
import { useFinished, useSettings } from '../hooks';
import { isAssisted } from '../logic/assisted';
import { countedSets, e1rm, recordsFor } from '../logic/stats';
import { fmt, fmtWeight, toDisplay } from '../logic/units';
import type { Units } from '../types';
import { ChevronRight } from './Icons';

function Trend({ points, units, assisted }: { points: { t: number; v: number }[]; units: Units; assisted?: boolean }) {
  if (points.length < 2) return <p className="muted small">Log this exercise twice to see your trend.</p>;
  const W = 320, H = 110, P = 8;
  const vs = points.map((p) => toDisplay(p.v, units));
  const min = Math.min(...vs), max = Math.max(...vs);
  const span = max - min || 1;
  // Assisted: less help is progress, so the line is flipped and still climbs as you get stronger.
  const xy = vs.map((v, i) => [P + (i / (vs.length - 1)) * (W - 2 * P), assisted ? P + ((v - min) / span) * (H - 2 * P) : H - P - ((v - min) / span) * (H - 2 * P)]);
  return (
    <figure className="trend">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={assisted ? 'Least assistance over time' : 'Estimated one-rep max over time'}>
        <polyline points={xy.map((p) => p.join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        {xy.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" fill="currentColor" />)}
      </svg>
      <figcaption className="muted small">
        {assisted
          ? <>Assistance: {fmt(Math.round(vs[0] * 10) / 10)} → {fmt(Math.round(vs[vs.length - 1] * 10) / 10)} {units} (less is stronger)</>
          : <>Estimated 1RM: {fmt(Math.round(vs[0]))} → {fmt(Math.round(vs[vs.length - 1]))} {units}</>}
      </figcaption>
    </figure>
  );
}

/** Every finished session of one exercise, newest first, with its records and 1RM trend. */
export function useExerciseHistory(id: string, excludeWorkoutId?: string) {
  const finished = useFinished();
  return useMemo(() => {
    const done = (finished ?? []).filter((w) => w.id !== excludeWorkoutId && w.finishedAt);
    const sessions: { t: number; workoutId: string; workoutName: string; timed: boolean; sets: { weight: number; reps: number }[] }[] = [];
    for (const w of done) {
      for (const e of w.exercises) {
        if (e.exerciseId !== id) continue;
        const sets = countedSets(e.sets);
        if (sets.length) sessions.push({ t: w.startedAt, workoutId: w.id, workoutName: w.name, timed: e.mode === 'time', sets });
      }
    }
    sessions.sort((a, b) => b.t - a.t);
    const assisted = isAssisted(id);
    const trend = assisted
      ? [...sessions].reverse().map((s) => ({ t: s.t, v: Math.min(...s.sets.map((x) => x.weight)) }))
      : [...sessions].reverse()
        .map((s) => ({ t: s.t, v: Math.max(...s.sets.map((x) => e1rm(x.weight, x.reps))) }))
        .filter((p) => p.v > 0);
    return { sessions, records: recordsFor(id, done), trend, timed: sessions[0]?.timed ?? false, loading: !finished };
  }, [finished, id, excludeWorkoutId]);
}

/** Personal records, trend and past sessions for one exercise. `limit` caps the session list. */
export function ExerciseHistory({ id, excludeWorkoutId, limit = 20, recordsFirst = true }: {
  id: string; excludeWorkoutId?: string; limit?: number; recordsFirst?: boolean;
}) {
  const { units } = useSettings();
  const { sessions, records, trend, timed, loading } = useExerciseHistory(id, excludeWorkoutId);
  if (loading) return null;
  if (!sessions.length) return recordsFirst ? <p className="muted small">No finished sessions of this exercise yet. Once you finish a workout with it, every session shows up here.</p> : null;

  const fmtSet = (x: { weight: number; reps: number }, t: boolean) => {
    const r = t ? fmtSecs(x.reps) : `${x.reps}`;
    return x.weight ? `${fmt(toDisplay(x.weight, units))}×${r}` : t ? r : `${r} reps`;
  };
  return (
    <>
      <section className="card">
        <h2>Personal records</h2>
        {timed ? (
          <div className="stats"><div><strong>{fmtSecs(records.maxReps)}</strong><small>Longest</small></div></div>
        ) : (
          <>
            {records.assisted ? (
              <div className="stats">
                <div><strong>{fmtWeight(records.maxWeight, units)}</strong><small>Least assistance × {records.maxWeightReps}</small></div>
                <div><strong>{records.maxReps}</strong><small>Most reps</small></div>
              </div>
            ) : (
              <div className="stats">
                <div><strong>{fmtWeight(records.maxWeight, units)}</strong><small>Heaviest × {records.maxWeightReps}</small></div>
                <div><strong>{fmtWeight(Math.round(records.bestE1rm * 10) / 10, units)}</strong><small>Best est. 1RM</small></div>
                <div><strong>{fmtWeight(records.maxVolume, units)}</strong><small>Best session volume</small></div>
              </div>
            )}
            {records.assisted && <p className="muted small">Assisted: the weight helps you, so less of it means you're stronger.</p>}
            <Trend points={trend} units={units} assisted={records.assisted} />
          </>
        )}
      </section>
      <section>
        <h2 className="section-label" style={{ marginBottom: 4 }}>{sessions.length > limit ? `Last ${limit} of ${sessions.length} sessions` : `${sessions.length} session${sessions.length === 1 ? '' : 's'}`}</h2>
        <ul className="plain" style={{ gap: 0 }}>
          {sessions.slice(0, limit).map((s) => {
            const best = !s.timed && s.t === records.maxWeightDate;
            return (
              <li key={s.workoutId}>
                <Link to={`/history/${s.workoutId}`} className="history-row">
                  <span className="small">
                    <strong>{fmtDate(s.t)}</strong>
                    <small className="muted">{s.workoutName}{best && <span className="pr-tag"> · {records.assisted ? 'Least assistance' : 'Heaviest'}</span>}</small>
                  </span>
                  <span className="mono small">{s.sets.map((x) => fmtSet(x, s.timed)).join(' · ')}</span>
                  <ChevronRight />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

/** History of one exercise in a sheet, for the workout screen and the plan preview. */
export function ExerciseHistorySheet({ exerciseId, excludeWorkoutId, onClose }: { exerciseId: string; excludeWorkoutId?: string; onClose: () => void }) {
  useBackClose(onClose);
  const { byId } = useExercises();
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Exercise history">
      <div className="modal-head">
        <h2>{exerciseName(byId, exerciseId)}</h2>
        <button className="ghost" onClick={onClose}>Close</button>
      </div>
      <div className="modal-body">
        <ExerciseHistory id={exerciseId} excludeWorkoutId={excludeWorkoutId} limit={50} />
        <Link className="link small align-center" to={`/exercises/${exerciseId}`}>Exercise info, notes and form video</Link>
      </div>
    </div>
  );
}
