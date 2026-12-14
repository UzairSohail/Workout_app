import { fmtReps } from '../format';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { backupDue, backupNow } from '../backup';
import { useAccount } from '../sync';
import { db, getProgramState, logBodyWeight, updateSettings } from '../db';
import { exerciseName, useExercises } from '../exercises';
import { useActiveWorkout, useFinished, useSettings } from '../hooks';
import { liftKey, SCHEME_LABEL, uses531, WEEKS_531 } from '../logic/schemes';
import { beginWorkout, startWorkout, type StartOptions } from '../logic/session';
import { clearDayDraft, daysKey, draftFor, useDayDraft } from '../logic/dayDraft';
import { workSets } from '../logic/planEdit';
import { PlanPreview } from '../components/PlanPreview';
import { fmt, fromDisplay, toDisplay } from '../logic/units';
import { EVERY_DAY, todaysEntry, weighInDay, weighInDue } from '../logic/weighIn';
import { dayKey, weekStart, weeklySummary, weekStreaks } from '../logic/progress';
import { changeText, weekStats } from '../components/WeightSummary';
import { AvatarFace, hasArt } from '../components/Avatar';
import { InstallTip } from '../components/InstallTip';
import { ExerciseImage } from '../components/ExerciseImage';
import { BoxIcon, CameraIcon, FlameIcon, MoonIcon, MoreIcon, PlayIcon, PlusIcon, ScaleIcon, SparkIcon } from '../components/Icons';
import { muscleBalance } from '../logic/balance';
import { deloadActive, deloadDue, DELOAD_AFTER_WEEKS } from '../logic/deload';
import { fresherDay, recentLoad, recoveryNote, tiredGroups } from '../logic/recovery';
import { NumInput } from '../components/NumInput';
import { hasGear } from '../logic/equipment';
import { fitDay, lastSplitDay, nextDayIndex, sessionSize } from '../logic/generator';
import { splitCatchUp } from '../logic/splitCatchUp';
import { TARGETS, type Target } from '../logic/targets';
import type { Day, Program, Settings, Workout } from '../types';

const greeting = (h = new Date().getHours()) => (h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening');

/** Shown on Home only when a weigh-in is due; the graph and averages live on the Weight page. */
function WeightCard({ settings }: { settings: Settings }) {
  const [value, setValue] = useState<number | null>(null);
  const units = settings.units;
  const daily = weighInDay(settings) === EVERY_DAY;
  return (
    <section className="card accent">
      <div className="section-head">
        <h2 className="row"><span className="lead-ico"><ScaleIcon /></span>{daily ? "Today's weight" : 'Weigh-in day'}</h2>
        <button className="link small" onClick={() => updateSettings({ weighInSkippedAt: Date.now() })}>{daily ? 'Not today' : 'Skip'}</button>
      </div>
      <div className="row tight-gap">
        <label className="mini-field grow"><span>Weight ({units})</span>
          <NumInput decimal ariaLabel="Today's weight" value={value} onChange={setValue} />
        </label>
        <button className="align-end" disabled={!value || value <= 0} onClick={() => value && logBodyWeight(fromDisplay(value, units))}>Save</button>
      </div>
    </section>
  );
}

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const compact = (n: number) => (n >= 1000 ? `${fmt(Math.round(n / 100) / 10)}k` : String(Math.round(n)));

/** Monday to Sunday of this week, with the days you trained filled in pink. */
function WeekStrip({ workouts }: { workouts: Workout[] }) {
  const start = weekStart(Date.now());
  const todayKey = dayKey(Date.now());
  const hits = new Set(workouts.filter((w) => w.startedAt >= start).map((w) => dayKey(w.startedAt)));
  return (
    <div className="week-strip" role="list" aria-label="This week">
      {DAY_LETTERS.map((letter, i) => {
        const d = new Date(start);
        d.setDate(d.getDate() + i);
        const k = dayKey(d.getTime());
        const hit = hits.has(k);
        const isToday = k === todayKey;
        const future = !isToday && d.getTime() > Date.now();
        return (
          <div key={i} role="listitem" aria-label={`${d.toLocaleDateString([], { weekday: 'long' })}${hit ? ', trained' : ''}`}>
            <span className={isToday ? 'is-today' : ''}>{letter}</span>
            <span className={`wd ${hit ? 'hit' : ''} ${isToday ? 'today' : ''} ${future ? 'future' : ''}`}>{d.getDate()}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Home() {
  const settings = useSettings();
  const finished = useFinished();
  const active = useActiveWorkout();
  const account = useAccount();
  const { byId } = useExercises();
  const navigate = useNavigate();
  const program = useLiveQuery(
    () => (settings.activeProgramId ? db.programs.get(settings.activeProgramId) : undefined),
    [settings.activeProgramId],
  );

  const state = useLiveQuery(
    () => (settings.activeProgramId ? getProgramState(settings.activeProgramId) : undefined),
    [settings.activeProgramId],
  );
  const is531 = !!program && uses531(program.days);
  const missingTm = is531 && !!state && program!.days.some((d) =>
    d.exercises.some((e) => e.scheme === '531' && state.lifts[liftKey('531', e.exerciseId)]?.weight == null));

  const weights = useLiveQuery(() => db.bodyWeight.toArray(), []);

  const [preview, setPreview] = useState<StartOptions>();
  const start = async (opts: { program?: Program; day?: Day; copyOf?: Workout; generated?: boolean }) => {
    await startWorkout(opts, byId);
    navigate('/workout');
  };

  const weekAgo = Date.now() - 7 * 864e5;
  const thisWeek = finished?.filter((w) => w.startedAt >= weekStart(Date.now())).length ?? 0;
  const streak = finished ? weekStreaks(finished).current : 0;
  // Only nag about skipped muscles once there's a few workouts' worth of data this week.
  const recent = finished?.filter((w) => w.startedAt > weekAgo).length ?? 0;
  const skipped = finished && byId.size > 0 && recent >= 2 ? muscleBalance(finished, byId, weekAgo).skipped : [];
  // Rotate from the last split day finished, however many times a week you train.
  const planned = program ? program.days[nextDayIndex(program, finished, settings.nextDayIndex)] : undefined;
  const lastDay = program ? lastSplitDay(program, finished) : undefined;
  // Show the day the way it will start: trimmed or filled to the session size, plus the core finisher.
  // A shared split's day is the same on both phones, so it starts as the split has it.
  const next = useMemo(() => planned && byId.size && !program?.shareCode
    ? fitDay(planned, {
      size: sessionSize(settings), finisher: !!settings.coreFinisher, finished,
      available: (id) => byId.has(id) && hasGear(byId.get(id), settings.missingEquipment),
    })
    : planned,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [planned, program?.shareCode, byId, finished, settings.sessionSize, settings.sessionExercises, settings.sessionMinutes, settings.coreFinisher, settings.missingEquipment]);
  // Finished the split's last day: offer a workout for whatever this round skipped before it starts over.
  const roundCatchUp = useMemo(() => program && byId.size
    ? splitCatchUp(program, finished, byId, {
      minutes: settings.sessionSize === 'minutes' ? settings.sessionMinutes ?? 60 : 60,
      available: (id) => byId.has(id) && hasGear(byId.get(id), settings.missingEquipment),
      skippedAt: settings.catchUpSkippedAt,
    })
    : undefined,
  [program, finished, byId, settings.sessionSize, settings.sessionMinutes, settings.missingEquipment, settings.catchUpSkippedAt]);
  const catchUpDay = roundCatchUp?.day;
  const roundDays = program && roundCatchUp ? roundList(program, roundCatchUp.round.days) : '';
  const skipCatchUp = () => {
    if (!roundCatchUp) return;
    if (program && storedDraft?.programId === program.id && storedDraft.dayId === roundCatchUp.day?.id) clearDayDraft();
    return updateSettings({ catchUpSkippedAt: roundCatchUp.round.end });
  };
  // Changes made to this day in the preview: Start uses them, and the card shows them.
  const storedDraft = useDayDraft();
  const draft = draftFor(storedDraft, program?.id, planned?.id, finished);
  // The catch-up can be changed in the preview the same way; Start then uses those changes.
  const anyCatchUpDraft = catchUpDay ? draftFor(storedDraft, program?.id, catchUpDay.id, finished) : undefined;
  // Changes made for an earlier round's catch-up don't carry over to this one.
  const catchUpDraft = anyCatchUpDraft && roundCatchUp && anyCatchUpDraft.savedAt > roundCatchUp.round.end ? anyCatchUpDraft : undefined;
  const startCatchUp = async () => {
    if (!catchUpDay) return;
    if (!catchUpDraft) return start({ program, day: catchUpDay, generated: true });
    await beginWorkout({ workout: catchUpDraft.workout });
    clearDayDraft();
    navigate('/workout');
  };
  const catchUpShown = catchUpDraft
    ? catchUpDraft.workout.exercises.map((e) => ({ exerciseId: e.exerciseId, sets: workSets(e), repMin: e.repMin, repMax: e.repMax }))
    : catchUpDay?.exercises ?? [];
  const startNext = async () => {
    if (!program || !draft) return start({ program, day: planned ?? next });
    // The split changed since: don't put back its old days with the rotation.
    const rotatedProgram = draft.daysKey === daysKey(program) ? draft.rotatedProgram : undefined;
    await beginWorkout({ workout: draft.workout, rotatedProgram });
    clearDayDraft();
    navigate('/workout');
  };
  const shown = draft
    ? draft.workout.exercises.map((e) => ({ exerciseId: e.exerciseId, sets: workSets(e), repMin: e.repMin, repMax: e.repMax, scheme: e.scheme }))
    : next?.exercises ?? [];
  // 5/3/1 has its own deload week built in.
  const deloadNow = deloadActive(settings);
  const suggestDeload = !is531 && !!finished && deloadDue(finished, settings);
  // Don't hammer muscles that were trained hard in the last two days; offer a rested day instead.
  const load = finished ? recentLoad(finished, byId) : new Map();
  const tired = program && next ? tiredGroups(next, load, byId) : [];
  const fresher = tired.length && program && next ? fresherDay(program.days, next, load, byId) : undefined;

  const weighIn = !active && !!weights && weighInDue(weights, settings);
  const today = weights ? todaysEntry(weights) : undefined;
  const latest = weights?.length ? weights.reduce((a, b) => (b.date > a.date ? b : a)) : undefined;
  const wk = weekStats(weights ?? []);
  const weeks = finished ? weeklySummary(finished, 6) : [];
  const volumeNow = weeks[weeks.length - 1]?.volume ?? 0;
  const volumeMax = Math.max(1, ...weeks.map((w) => w.volume));
  const nextSets = shown.reduce((a, e) => a + e.sets, 0);

  return (
    <>
      <header className="home-head">
        <div className="page-head">
          <p className="greeting">{new Date().toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}</p>
          <h1>{greeting()}{settings.name ? `, ${settings.name}` : ''}</h1>
        </div>
        <Link className={`avatar${hasArt(settings) ? ' art' : ''}`} to="/settings/profile" aria-label={settings.name ? 'Profile' : 'Add your name'}><AvatarFace s={settings} /></Link>
      </header>

      {finished && (
        <Link className="plain-link" to="/history" aria-label="History">
          <WeekStrip workouts={finished} />
          <p className="week-line">
            <span><strong>{thisWeek}</strong> session{thisWeek === 1 ? '' : 's'} this week</span>
            {streak > 1 && <span className="streak"><FlameIcon />{streak}-week streak</span>}
          </p>
        </Link>
      )}

      {active && (
        <section className="card accent">
          <p className="eyebrow">In progress</p>
          <h2>{active.name}</h2>
          <p className="muted small">Started {new Date(active.startedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</p>
          <Link className="button wide" to="/workout"><PlayIcon />Resume</Link>
        </section>
      )}

      {!active && suggestDeload && (
        <section className="card accent">
          <h2 className="row"><span className="lead-ico"><MoonIcon /></span>Time for a lighter week</h2>
          <p className="muted small">You've trained hard for {DELOAD_AFTER_WEEKS}+ weeks in a row. A deload week (half the sets, about 10% lighter) lets your body catch up, and you usually come back stronger.</p>
          <button className="wide" onClick={() => { const now = Date.now(); updateSettings({ deloadUntil: now + 7 * 864e5, lastDeloadAt: now }); }}>Start a deload week</button>
          <button className="ghost wide" onClick={() => updateSettings({ deloadSnoozedAt: Date.now() })}>Not now</button>
        </section>
      )}

      {weighIn && <WeightCard settings={settings} />}

      {!active && program && roundCatchUp && catchUpDay && (
        <section className="card hero-card" aria-label="Next workout">
          <div className="hero-top">
            <div>
              <p className="eyebrow">Next up · {program.name} · end of round</p>
              <h2 className="hero-title">{catchUpDay.name}</h2>
              <p className="muted small" style={{ margin: 0 }}>Round done: {roundDays}</p>
            </div>
            <div className="thumb-stack" aria-hidden>
              {catchUpShown.slice(0, 3).map((e, i) => <ExerciseImage key={i} exercise={byId.get(e.exerciseId)} />)}
              {catchUpShown.length > 3 && <span className="more">+{catchUpShown.length - 3}</span>}
            </div>
          </div>
          <p className="notice">That round skipped your {partList(roundCatchUp.missed)}. This short workout trains them before the split starts over.</p>
          <ul className="hero-list">
            {catchUpShown.map((e, i) => (
              <li key={i}><span>{exerciseName(byId, e.exerciseId)}</span><span className="mono">{`${e.sets} × ${fmtReps(e.repMin, e.repMax)}`}</span></li>
            ))}
          </ul>
          <button className="link small align-center" onClick={() => { if (anyCatchUpDraft && !catchUpDraft) clearDayDraft(); setPreview({ program, day: catchUpDay, generated: true }); }}>
            {catchUpDraft ? 'Changed by you · see or undo' : 'Look at it and change it'}
          </button>
          <button className="wide" onClick={startCatchUp}><PlayIcon />Start {catchUpDay.name}</button>
          <div className="chips" style={{ marginTop: 0 }}>
            <span className="chips-label">Or do</span>
            {(next ? [next, ...program.days.filter((d) => d.id !== next.id)] : program.days).map((d) => (
              <button key={d.id} className="chip" onClick={async () => { await skipCatchUp(); await start({ program, day: program.days.find((x) => x.id === d.id) ?? d }); }}>{d.name}</button>
            ))}
          </div>
          <button className="ghost wide" onClick={skipCatchUp}>Skip this catch-up</button>
        </section>
      )}

      {!active && program && next && !catchUpDay && (
        <section className="card hero-card" aria-label="Next workout">
          <div className="hero-top">
            <div>
              <p className="eyebrow">Next up · {program.name}{is531 && state ? ` · wk ${state.week + 1} (${WEEKS_531[state.week].name})` : ''}</p>
              <h2 className="hero-title">{next.name}</h2>
              {lastDay && <p className="muted small" style={{ margin: 0 }}>Last time: {program.days[lastDay.index].name}, {new Date(lastDay.at).toLocaleDateString([], { weekday: 'long' })}</p>}
            </div>
            <div className="thumb-stack" aria-hidden>
              {shown.slice(0, 3).map((e, i) => <ExerciseImage key={i} exercise={byId.get(e.exerciseId)} />)}
              {shown.length > 3 && <span className="more">+{shown.length - 3}</span>}
            </div>
          </div>
          <div className="hero-meta">
            <span><strong>{shown.length}</strong> exercise{shown.length === 1 ? '' : 's'}</span>
            <span><strong>{nextSets}</strong> sets</span>
            <Link className="small" to="/settings/training#size" aria-label="Change workout size">Change size</Link>
          </div>
          {missingTm && (
            <p className="notice">Set your training maxes first so the app can work out your weights. <Link to={`/programs/${program.id}`}>Set them</Link></p>
          )}
          {deloadNow && <p className="notice">Deload week until {new Date(settings.deloadUntil!).toLocaleDateString([], { weekday: 'long' })}: half the sets, about 10% lighter. <button className="link small" onClick={() => updateSettings({ deloadUntil: Date.now() })}>End it</button></p>}
          {tired.length > 0 && (
            <div className="notice">
              {recoveryNote(tired, load)} {fresher ? <>{fresher.name} is fresher today.</> : <>A rest day or a lighter session would help.</>}
              {fresher && <button className="secondary wide" onClick={() => start({ program, day: fresher })}>Do {fresher.name} instead</button>}
            </div>
          )}
          {roundCatchUp && !catchUpDay && (
            <p className="notice">
              Round done: {roundDays}. It trained every muscle part, so no catch-up workout is needed.{' '}
              <button className="link small" onClick={skipCatchUp}>Got it</button>
            </p>
          )}
          <ul className="hero-list">
            {shown.slice(0, 3).map((e, i) => (
              <li key={i}><span>{exerciseName(byId, e.exerciseId)}</span><span className="mono">{e.scheme ? SCHEME_LABEL[e.scheme] : `${e.sets} × ${fmtReps(e.repMin, e.repMax)}`}</span></li>
            ))}
          </ul>
          <button className="link small align-center" onClick={() => setPreview({ program, day: planned ?? next })}>
            {draft ? 'Changed by you · see or undo' : shown.length > 3 ? `See all ${shown.length} and change them` : 'Look at it and change it'}
          </button>
          <button className="wide" onClick={startNext}><PlayIcon />Start {next.name}</button>
          {program.days.length > 1 && (
            <div className="chips" style={{ marginTop: 0 }}>
              <span className="chips-label">Or swap to</span>
              {program.days.filter((d) => d.id !== next.id).map((d) => (
                <button key={d.id} className="chip" onClick={() => start({ program, day: d })}>{d.name}</button>
              ))}
            </div>
          )}
        </section>
      )}

      {!active && !program && (
        <section className="card hero-card">
          <p className="eyebrow">Get started</p>
          <h2 className="hero-title" style={{ fontSize: '2rem' }}>Pick a split</h2>
          <p className="muted">Choose a built-in program or build your own, and the app will line up each day for you.</p>
          <Link className="button wide" to="/programs/generate?mode=week"><SparkIcon />Build a routine for me</Link>
          <Link className="button secondary wide" to="/programs">Choose a split</Link>
        </section>
      )}

      {finished && finished.length > 0 && (
        <section className="tiles">
          <Link className="tile" to="/weight">
            <span className="tile-label">Body weight</span>
            {latest ? (
              <>
                <span className="tile-value">{fmt(Math.round(toDisplay(latest.weight, settings.units) * 10) / 10)}<small> {settings.units}</small></span>
                <span className={`tile-note ${wk.thisWeekChange != null && wk.thisWeekChange < 0 ? 'up' : ''}`}>
                  {wk.thisWeekChange != null ? `${changeText(wk.thisWeekChange, settings.units)} vs last wk` : today ? 'Logged today' : 'Tap to log'}
                </span>
              </>
            ) : (
              <><span className="tile-value">–</span><span className="tile-note">Tap to log</span></>
            )}
          </Link>
          <Link className="tile" to="/history?tab=progress">
            <span className="tile-label">Volume this week</span>
            <span className="tile-value">{compact(toDisplay(volumeNow, settings.units))}<small> {settings.units}</small></span>
            <span className="mini-bars" aria-hidden>
              {weeks.map((w) => <span key={w.start} style={{ height: `${Math.max(8, (w.volume / volumeMax) * 100)}%` }} />)}
            </span>
          </Link>
        </section>
      )}

      {skipped.length > 0 && <p className="small muted" style={{ margin: 0 }}>Not trained this week: {skipped.join(', ')}</p>}

      {!active && (
        <nav className="quick" aria-label="Other ways to train">
          <Link to="/programs/generate?mode=today"><span className="ico"><SparkIcon /></span>Build for today</Link>
          <Link to="/import"><span className="ico"><CameraIcon /></span>From screenshot</Link>
          <button onClick={() => start({})}><span className="ico"><PlusIcon /></span>Empty workout</button>
          <Link to="/start"><span className="ico"><MoreIcon /></span>More ways</Link>
        </nav>
      )}

      {!active && <InstallTip />}

      {!active && finished && !account.signedIn && backupDue(settings.lastBackupAt, finished.length) && (
        <section className="card backup-nudge">
          <span className="lead-ico neutral"><BoxIcon /></span>
          {account.available ? (
            <>
              <span className="grow small">Your history only lives on this phone. Sign in to keep it safe and on every phone.</span>
              <Link className="button secondary" to="/settings/account">Sign in</Link>
            </>
          ) : (
            <>
              <span className="grow small">Your history only lives on this phone. Save a backup now and then.</span>
              <button className="secondary" onClick={() => backupNow().catch(() => {})}>Back up</button>
            </>
          )}
        </section>
      )}
      {preview && <PlanPreview opts={preview} today onClose={() => setPreview(undefined)} />}
    </>
  );
}

/** "lats, upper traps and soleus", or the first few and how many more. */
/** "Pull (Sun 29 Nov), Push (Thu 3 Dec) and Legs (Fri 4 Dec)" */
function roundList(program: Program, days: { dayId: string; at: number }[]): string {
  const items = days.map((d) => `${program.days.find((x) => x.id === d.dayId)?.name ?? 'Day'} (${new Date(d.at).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })})`);
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}` : items.join('');
}

function partList(parts: Target[]): string {
  const names = parts.map((t) => TARGETS[t].label.replace(' and forearm', '').toLowerCase());
  const shown = names.length > 5 ? [...names.slice(0, 4), `${names.length - 4} more`] : names;
  return shown.length > 1 ? `${shown.slice(0, -1).join(', ')} and ${shown[shown.length - 1]}` : shown[0];
}
