import { useEffect, useState } from 'react';

/**
 * 3D motion clips from github.com/cihataykas/talktofit-3d-exercises (MIT), pinned to one commit and
 * loaded straight from GitHub so the app itself stays small. The player in src/player3d is that
 * repository's web player. public/exercise3d.json maps our exercise ids to its clips.
 */
export const MOTION_COMMIT = 'af19398b6309c9985e064c4cedbbab2cdc6414cc';
export const MOTION_DATA = `https://raw.githubusercontent.com/cihataykas/talktofit-3d-exercises/${MOTION_COMMIT}/data`;

export interface Mistake {
  id: string;
  label: string;
  region: string;
}

export interface Motion {
  clip: string;
  /** Strength of each muscle in the clip, in its order, for the highlight. */
  shares: number[];
  mistakes: Mistake[];
}

type Row = [clip: string, shares: number[], mistakes: [string, string, string][]];

let index: Promise<Record<string, Row>> | null = null;

export function loadMotionIndex() {
  index ??= fetch(`${import.meta.env.BASE_URL}exercise3d.json`)
    .then((r) => (r.ok ? (r.json() as Promise<Record<string, Row>>) : {}))
    .catch(() => {
      index = null;
      return {};
    });
  return index;
}

export function toMotion(row: Row | undefined): Motion | null {
  if (!row) return null;
  const [clip, shares, mistakes] = row;
  return { clip, shares, mistakes: mistakes.map(([id, label, region]) => ({ id, label, region })) };
}

/** The 3D clip for an exercise, null when it has none, undefined while loading. */
export function useMotion(exerciseId: string | undefined) {
  const [motion, setMotion] = useState<Motion | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    if (!exerciseId) setMotion(null);
    else loadMotionIndex().then((all) => live && setMotion(toMotion(all[exerciseId])));
    return () => { live = false; };
  }, [exerciseId]);
  return motion;
}

export type Body = 'male' | 'female';
const BODY_KEY = 'motionBody';
export const getBody = (): Body => (localStorage.getItem(BODY_KEY) === 'female' ? 'female' : 'male');
export const setBody = (b: Body) => localStorage.setItem(BODY_KEY, b);
