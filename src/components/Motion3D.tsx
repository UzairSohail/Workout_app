import { useEffect, useRef, useState } from 'react';
import { ExercisePlayer } from '../player3d';
import { MOTION_DATA, getBody, setBody, type Body, type Mistake, type Motion } from '../exercise3d';

/** Theme accent for the muscle highlight. */
const accent = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ec4899';

/**
 * The exercise moving in 3D: drag to turn it, tap a common mistake to see it done wrong next to
 * the right way. Loaded lazily (three.js), so it costs nothing until an exercise page opens.
 */
export default function Motion3D({ motion, name, onFail }: { motion: Motion; name: string; onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<ExercisePlayer | null>(null);
  const [body, setBodyState] = useState<Body>(getBody);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);
  const [mistake, setMistake] = useState<Mistake | null>(null);
  const [wrong, setWrong] = useState(true);

  useEffect(() => {
    const p = new ExercisePlayer(canvas.current!, { data: MOTION_DATA, accent: accent() });
    player.current = p;
    return () => {
      p.dispose();
      player.current = null;
    };
  }, []);

  useEffect(() => {
    const p = player.current!;
    let live = true;
    setReady(false);
    setMistake(null);
    p.load(motion.clip, body, motion.shares).then(
      (done) => {
        if (!live || !done) return;
        p.speed = slow ? 0.5 : 1;
        if (paused) p.pause();
        setReady(true);
      },
      () => live && onFail(),
    );
    return () => { live = false; };
    // Only reload when the clip or body changes; speed and pause are applied in place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motion.clip, body]);

  const showMistake = (m: Mistake | null, w = true) => {
    setMistake(m);
    setWrong(w);
    player.current?.compare(m ? { id: m.id, region: m.region } : null, w);
  };

  return (
    <div className="motion">
      <div className="hero motion-stage">
        <canvas ref={canvas} aria-label={`${name} shown moving in 3D. Drag to turn it.`} />
        {!ready && <div className="motion-loading muted small">Loading 3D…</div>}
        {mistake && ready && (
          <span className={`motion-badge ${wrong ? 'bad' : 'good'}`}>{wrong ? `Wrong: ${mistake.label.toLowerCase()}` : 'Right way'}</span>
        )}
      </div>
      <div className="motion-bar">
        <div className="segmented" role="group" aria-label="Body">
          {(['male', 'female'] as const).map((b) => (
            <button key={b} className={body === b ? 'on' : ''} onClick={() => { setBody(b); setBodyState(b); }}>{b === 'male' ? 'Man' : 'Woman'}</button>
          ))}
        </div>
        <span className="grow" />
        <button className="chip" onClick={() => { const s = !slow; setSlow(s); if (player.current) player.current.speed = s ? 0.5 : 1; }}>
          {slow ? '½×' : '1×'}
        </button>
        <button className="chip" onClick={() => { const p = !paused; setPaused(p); if (p) player.current?.pause(); else player.current?.play(); }}>
          {paused ? 'Play' : 'Pause'}
        </button>
      </div>
      {motion.mistakes.length > 0 && (
        <div className="motion-mistakes">
          <h3 className="small muted">Common mistakes · tap to see</h3>
          <div className="chips">
            {motion.mistakes.map((m) => (
              <button key={m.id} className={`chip ${mistake?.id === m.id ? 'on' : ''}`} disabled={!ready}
                onClick={() => (mistake?.id === m.id ? showMistake(null) : showMistake(m))}>{m.label}</button>
            ))}
          </div>
          {mistake && (
            <div className="chips">
              <button className="chip" onClick={() => showMistake(mistake, !wrong)}>{wrong ? 'Show the right way' : 'Show the mistake'}</button>
              <button className="chip" onClick={() => showMistake(null)}>Done</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
