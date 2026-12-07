import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../db';
import { ExerciseImage } from '../components/ExerciseImage';
import { PhotoControls, useExercisePhoto } from '../components/ExercisePhoto';
import { MuscleTags } from '../components/MuscleTags';
import { StickyNote } from '../components/ExerciseNote';
import { cap, useExercises } from '../exercises';
import { ExerciseHistory } from '../components/ExerciseHistory';
import { ChevronLeft, VideoIcon } from '../components/Icons';
import { toast } from '../components/UndoBar';

export function ExerciseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { byId, loading } = useExercises();
  const ex = byId.get(id!);
  const ownPhoto = useExercisePhoto(ex?.id);
  const note = useLiveQuery(async () => (await db.exerciseNotes.get(id!))?.note ?? '', [id]) ?? '';
  const [editingNote, setEditingNote] = useState(false);

  if (!ex) return loading ? <p className="muted">Loading…</p> : <p>Exercise not found.</p>;

  const video = ex.videoUrl || `https://www.youtube.com/results?search_query=${encodeURIComponent(`${ex.name} exercise form`)}`;

  return (
    <>
      <div className="detail-hero">
        <ExerciseImage exercise={ex} animate className="hero" />
        <button className="icon-btn float" onClick={() => navigate(-1)} aria-label="Back"><ChevronLeft /></button>
      </div>
      {ex.similarTo && !ownPhoto && <p className="muted small similar-note">Photos show a similar movement: {ex.similarTo}.</p>}
      <header className="page-head">
        <h1 style={{ fontSize: '1.75rem', letterSpacing: '-0.035em' }}>{ex.name}</h1>
        <MuscleTags exercise={ex} />
        <p className="small" style={{ margin: 0, color: 'var(--faint)' }}>{cap(ex.equipment)}</p>
      </header>

      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <div className="grow"><PhotoControls exerciseId={ex.id} hasPhoto={!!ownPhoto} /></div>
        <a className="button secondary" href={video} target="_blank" rel="noreferrer" style={{ flexShrink: 0 }}>
          <VideoIcon />{ex.videoUrl ? 'Video' : 'Form video'}
        </a>
      </div>

      <section className="card">
        <h2>Your notes</h2>
        <StickyNote exerciseId={ex.id} note={note} editing={editingNote} setEditing={setEditingNote} emptyLabel="+ Add a note (seat height, grip…)" />
      </section>

      <ExerciseHistory id={ex.id} recordsFirst={false} />

      {ex.instructions.length > 0 && (
        <section className="card">
          <h2>How to do it</h2>
          <ol>{ex.instructions.map((s, i) => <li key={i}>{s}</li>)}</ol>
        </section>
      )}

      {ex.custom && (
        <button className="ghost danger wide" onClick={async () => {
          const row = await db.customExercises.get(ex.id);
          await db.customExercises.delete(ex.id);
          navigate('/exercises', { replace: true });
          if (row) toast(`Deleted ${ex.name}. Logged sets stay in your history.`, () => db.customExercises.put(row));
        }}>Delete custom exercise</button>
      )}
      {!ex.custom && ex.images.length > 0 && <p className="muted small credit">Library photos{ex.similarTo ? '' : ' and instructions'}: free-exercise-db (public domain).</p>}
      {!ex.custom && ex.images.length === 0 && !ownPhoto && <p className="muted small credit">No photos for this one yet. Add your own above, or use the form video link.</p>}
    </>
  );
}
