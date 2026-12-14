import { cloudAvailable } from '../sync/config';
import { syncNowMessage, useAccount } from '../sync';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '../db';
import { exerciseName, useExercises } from '../exercises';
import { useActiveWorkout } from '../hooks';
import { startWorkout } from '../logic/session';
import { CalendarIcon, ChatIcon, CameraIcon, ChevronLeft, SyncIcon, PlusIcon, SparkIcon, XIcon } from '../components/Icons';
import type { Workout } from '../types';
import { toast } from '../components/UndoBar';
import { PlanPreview } from '../components/PlanPreview';
import { useState } from 'react';

/** Every way to start a workout other than the split's next day, kept off Today so it stays simple. */
export function StartPage() {
  const navigate = useNavigate();
  const active = useActiveWorkout();
  const { byId } = useExercises();
  const saved = useLiveQuery(() => db.savedWorkouts.orderBy('name').toArray(), []);

  const [open, setOpen] = useState<Workout>();
  const account = useAccount();
  const [syncing, setSyncing] = useState(false);
  const syncNow = async () => {
    setSyncing(true);
    toast(await syncNowMessage());
    setSyncing(false);
  };
  const start = async () => {
    await startWorkout({}, byId);
    navigate('/workout', { replace: true });
  };

  return (
    <>
      <header className="page-head">
        <button className="ghost back" onClick={() => navigate(-1)}><ChevronLeft />Back</button>
        <h1>Other ways to train</h1>
      </header>

      {saved && saved.length > 0 && (
        <section>
          <h2>Your saved workouts</h2>
          <p className="muted small">Tap one to look at it, change it and start it.</p>
          <ul className="list">
            {saved.map((t) => (
              <li key={t.id} className="saved-row">
                <button className="list-item" onClick={() => setOpen(t)} aria-label={`Open ${t.name}`}>
                  <span>
                    <strong>{t.name}</strong>
                    <small className="muted">{t.exercises.length} exercise{t.exercises.length === 1 ? '' : 's'} · {t.exercises.slice(0, 3).map((e) => exerciseName(byId, e.exerciseId)).join(', ')}{t.exercises.length > 3 ? '…' : ''}</small>
                  </span>
                </button>
                <button className="ghost danger" aria-label={`Delete ${t.name}`}
                  onClick={async () => { await db.savedWorkouts.delete(t.id); toast(`Deleted "${t.name}"`, () => db.savedWorkouts.put(t)); }}><XIcon /></button>
              </li>
            ))}
          </ul>
        </section>
      )}


      {active ? (
        <section className="card accent">
          <h2>Workout in progress</h2>
          <p className="muted small">Finish or discard {active.name} before starting another.</p>
          <Link className="button wide" to="/workout">Resume</Link>
        </section>
      ) : (
        <ul className="list">
          <li>
            <Link className="list-item" to="/programs/generate?mode=today">
              <span className="lead-ico" aria-hidden><SparkIcon /></span>
              <span><strong>Make today's workout for me</strong><small className="muted">Built from your history, sized to the time you have</small></span>
            </Link>
          </li>
          <li>
            <Link className="list-item" to="/describe">
              <span className="lead-ico" aria-hidden><ChatIcon /></span>
              <span><strong>Describe what you want</strong><small className="muted">“45 min, sore shoulders, no barbell”, and the AI coach builds it</small></span>
            </Link>
          </li>
          <li>
            <button className="list-item" onClick={() => start()}>
              <span className="lead-ico" aria-hidden><PlusIcon /></span>
              <span><strong>Empty workout</strong><small className="muted">Add exercises as you go</small></span>
            </button>
          </li>
          {cloudAvailable && (
            <li>
              <Link className="list-item" to="/programs/join">
                <span className="lead-ico" aria-hidden><PlusIcon /></span>
                <span><strong>Get your partner's workout</strong><small className="muted">Type the code they shared</small></span>
              </Link>
            </li>
          )}
          {account.signedIn && (
            <li>
              <button className="list-item" disabled={syncing} onClick={syncNow}>
                <span className="lead-ico" aria-hidden><SyncIcon /></span>
                <span><strong>{syncing ? 'Syncing…' : 'Sync now'}</strong><small className="muted">Get your partner's latest changes right away</small></span>
              </button>
            </li>
          )}
          <li>
            <Link className="list-item" to="/import">
              <span className="lead-ico" aria-hidden><CameraIcon /></span>
              <span><strong>Copy a plan from a screenshot</strong><small className="muted">Turn a photo of a workout into one you can log</small></span>
            </Link>
          </li>
          <li>
            <Link className="list-item" to="/programs">
              <span className="lead-ico" aria-hidden><CalendarIcon /></span>
              <span><strong>Change my split</strong><small className="muted">Pick, build or edit a weekly routine</small></span>
            </Link>
          </li>
        </ul>
      )}

      {open && <PlanPreview saved={open} onClose={() => setOpen(undefined)} />}
    </>
  );
}
