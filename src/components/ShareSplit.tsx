import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { db, getProgramState, getSettings, uid, updateSettings } from '../db';
import { useExercises } from '../exercises';
import { useActiveWorkout, useFinished, useSettings } from '../hooks';
import { clearDayDraft, draftFor, useDayDraft } from '../logic/dayDraft';
import { dayOptions, differsFromDay, programWithDay, saveDayToSplit } from '../logic/dayToSplit';
import { nextDayIndex } from '../logic/generator';
import { buildWorkout } from '../logic/session';
import { shareSplit, unshareSplit, useAccount } from '../sync';
import { showCode } from '../sync/share';
import type { Day, Program, Workout } from '../types';
import { toast } from './UndoBar';

/**
 * What a day of this split will look like on this phone (in the workout going on now, in the preview from Today,
 * or as Today's Start builds it) when that differs from the day in the split. A partner's phone only gets the
 * split, so edits, fill-ins, catch-up additions and the core finisher seen here don't reach them until put in it.
 */
function usePendingChanges(program: Program): { day: Day; workout: Workout; fromDraft: boolean } | undefined {
  const settings = useSettings();
  const { byId } = useExercises();
  const finished = useFinished();
  const active = useActiveWorkout();
  const stored = useDayDraft();
  const [next, setNext] = useState<{ dayId: string; workout: Workout }>();
  const isActive = settings.activeProgramId === program.id;
  const nextDay = isActive && finished ? program.days[nextDayIndex(program, finished, settings.nextDayIndex)] : undefined;
  // Today's next day as Start would build it, for when nothing was changed by hand.
  useEffect(() => {
    if (!nextDay || !byId.size) return setNext(undefined);
    let live = true;
    buildWorkout({ program, day: nextDay, asIfOwn: true }, byId).then((b) => { if (live) setNext({ dayId: nextDay.id, workout: b.workout }); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [program, nextDay?.id, byId.size, finished?.length, settings]);
  const pick = (w: Workout | undefined, dayId: string | undefined, fromDraft: boolean) => {
    const day = w && program.days.find((d) => d.id === dayId);
    if (!w || !day || !byId.size) return undefined;
    return differsFromDay(day, w, dayOptions(day, settings, byId, program.builtIn, true)) ? { day, workout: w, fromDraft } : undefined;
  };
  if (active && active.programId === program.id) return pick(active, active.dayId, false);
  const draft = stored && draftFor(stored, program.id, stored.dayId, finished);
  if (draft) return pick(draft.workout, draft.dayId, true);
  return pick(next?.workout, next?.dayId, true);
}

/** Share a split with a partner: same exercises on both phones, each person's logs and weights stay their own. */
export function ShareSplit({ program, startOpen = false }: { program: Program; startOpen?: boolean }) {
  const a = useAccount();
  const navigate = useNavigate();
  const [open, setOpen] = useState(startOpen);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  const code = program.shareCode;
  const pending = usePendingChanges(program);
  const settings = useSettings();
  const { byId } = useExercises();
  const box = useRef<HTMLElement>(null);
  // Opened from a "Share" link: bring the panel into view, since it sits below the split's days.
  useEffect(() => {
    if (startOpen) box.current?.scrollIntoView({ block: 'center' });
  }, [startOpen]);

  if (!a.available) return null;
  if (!open) {
    return (
      <button className="secondary wide" onClick={() => setOpen(true)}>
        {code ? 'Shared with partner' : 'Share with partner'}
      </button>
    );
  }

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setErr('');
    try {
      await fn();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    const text = `Join my workout split "${program.name}" in the Workout app: Splits > Join your partner, code ${showCode(code!)}`;
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
    } catch {
      return; // closed the share sheet
    }
    try {
      await navigator.clipboard.writeText(showCode(code!));
      setCopied(true);
    } catch {
      /* the code is on screen anyway */
    }
  };

  const when = pending?.fromDraft ? 'for your next workout' : 'in the workout you are doing';
  const keepChanges = pending && !program.builtIn && a.signedIn && (
    <div className="notice">
      <p className="small" style={{ margin: 0 }}>
        {pending.workout.exercises.length !== pending.day.exercises.length ? (
          <>
            {pending.day.name} {when} has {pending.workout.exercises.length} exercises on this phone, but the split itself has {pending.day.exercises.length}.
            Your phone adds some by itself (to fill your session, catch up or finish with core). A shared split is the same workout on both phones,
            so those aren't added to it. Put all {pending.workout.exercises.length} in the split to keep them for both of you.
          </>
        ) : (
          <>
            You changed {pending.day.name} {when}, but only on this phone. The split itself still has the old {pending.day.name},
            so that's what your partner {code ? 'has' : 'will get'}.
          </>
        )}
      </p>
      <button className="wide" disabled={busy} onClick={() => act(async () => {
        if (!(await saveDayToSplit(program.id, pending.day.id, pending.workout, settings, byId, true))) return;
        if (pending.fromDraft) clearDayDraft();
        toast(code ? `${pending.day.name} updated. Your partner gets it on their next sync.` : `${pending.day.name} updated in the split.`);
      })}>
        Put {pending.day.name} as it is here in the split
      </button>
    </div>
  );

  return (
    <section className="card form" ref={box}>
      <h2>Share with partner</h2>
      {keepChanges}
      {!a.signedIn ? (
        <p className="muted small">
          Sign in first so your partner's phone can get your changes.{' '}
          <Link to="/settings/account">Go to Account and sync</Link>
        </p>
      ) : code ? (
        <>
          <p className="share-code" aria-label="Share code">{showCode(code)}</p>
          <p className="muted small">
            Your partner signs in with their own account, then opens Splits, taps Join your partner and types this code.
            You both see the same exercises, and changes either of you make show on both phones. Workouts, weights and progress stay separate.
          </p>
          <button className="wide" onClick={send}>{copied ? 'Code copied' : 'Send code'}</button>
          <button className="ghost danger wide" disabled={busy} onClick={() => act(() => unshareSplit(program.id))}>
            Stop sharing
          </button>
          <p className="muted small">Stopping keeps a copy of the split on both phones; it just stops updating.</p>
        </>
      ) : program.builtIn ? (
        <>
          <p className="muted small">
            Built-in splits can't be changed, so sharing makes it your own split first, with the same exercises and your place in it kept.
            {pending && ` Your changes to ${pending.day.name} ${when} go into it too.`}
            You'll both train with the same exercises and keep your own workouts, weights and progress.
          </p>
          <button className="wide" disabled={busy} onClick={() => act(async () => {
            const id = await ownCopy(pending ? programWithDay(program, pending.day.id, pending.workout, dayOptions(pending.day, settings, byId, true, true)) : program);
            if (pending?.fromDraft) clearDayDraft();
            await shareSplit(id);
            navigate(`/programs/${id}?share=1`, { replace: true });
          })}>
            {busy ? 'One moment…' : 'Get share code'}
          </button>
        </>
      ) : (
        <>
          <p className="muted small">
            Get a code for your partner. You'll both train with the same exercises and keep your own workouts, weights and progress.
          </p>
          <button className="wide" disabled={busy} onClick={() => act(() => shareSplit(program.id))}>
            {busy ? 'One moment…' : 'Get share code'}
          </button>
        </>
      )}
      {err && <p className="error small">{err}</p>}
    </section>
  );
}

/**
 * Turns a built-in split into the person's own, keeping day ids, starting weights and their place in it,
 * and makes it active if the built-in one was. Returns the new split's id.
 */
async function ownCopy(p: Program): Promise<string> {
  const settings = await getSettings();
  const finished = (await db.workouts.toArray()).filter((w) => w.finishedAt);
  const id = uid();
  await db.programs.put({ ...structuredClone(p), id, name: `Our ${p.name}`, builtIn: false, shareCode: undefined, createdAt: Date.now() });
  const state = await getProgramState(p.id);
  await db.programState.put({ ...structuredClone(state), programId: id });
  if (settings.activeProgramId === p.id) {
    await updateSettings({ activeProgramId: id, nextDayIndex: nextDayIndex(p, finished, settings.nextDayIndex) });
  }
  return id;
}
