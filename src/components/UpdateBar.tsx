import { checkForUpdate, dismissUpdate, downloadUpdate, hasUpdate, useAppUpdate } from '../appUpdate';

/** Android app only: says when a newer APK is out, with a button that downloads it. */
export function UpdateBar() {
  const u = useAppUpdate();
  if (!hasUpdate(u) || u.dismissed) return null;
  return (
    <div className="undo-bar update-bar" role="status" aria-live="polite">
      <span>A new version of the app is ready</span>
      <span className="row">
        <button className="link" onClick={() => { dismissUpdate(); downloadUpdate(); }}>Update</button>
        <button className="link muted" onClick={dismissUpdate} aria-label="Not now">Later</button>
      </span>
    </div>
  );
}

/** Settings > App update. */
export function AppUpdateCard() {
  const u = useAppUpdate();
  const newer = hasUpdate(u);
  return (
    <section className="card form">
      <h2>{newer ? 'Update available' : 'Android app'}</h2>
      <p className="muted small">
        {u.installed != null ? `You have build ${u.installed}.` : 'This app is from before the update button, so it can\'t tell its version. Download the latest once and this will work from then on.'}
        {u.latest != null && ` The newest is build ${u.latest}.`}
        {u.checkedAt > 0 && !newer && u.installed != null && u.latest != null && ' You\'re up to date.'}
        {' '}New screens and features arrive by themselves; this is only for the app itself.
      </p>
      {u.error && <p className="small">Couldn't check: {u.error}</p>}
      {newer || u.installed == null ? (
        <button className="primary wide" onClick={downloadUpdate}>Download update</button>
      ) : (
        <button className="secondary wide" onClick={() => checkForUpdateSafe()} disabled={u.checking}>
          {u.checking ? 'Checking…' : 'Check for updates'}
        </button>
      )}
      <p className="muted small">The download shows up in your notifications. Tap it to install over the old app; your data stays.</p>
    </section>
  );
}

const checkForUpdateSafe = () => checkForUpdate().catch(() => {});
