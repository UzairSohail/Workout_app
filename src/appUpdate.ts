import { useSyncExternalStore } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';

/**
 * Android app updates. Screens and features come from the live site, so they update by themselves;
 * this is only for the APK (the native shell), which changes when the Android project does.
 * The Android workflow writes "Build N" (its run number, which is also the APK's versionCode)
 * into the android-latest release notes, and the app compares that with its own build.
 */
export const APK_URL = 'https://github.com/UzairSohail/Workout_app/releases/download/android-latest/Workout.apk';
const RELEASE_API = 'https://api.github.com/repos/UzairSohail/Workout_app/releases/tags/android-latest';
const CHECK_EVERY = 6 * 60 * 60 * 1000;

export type UpdateState = {
  /** The installed APK's build, or null when it can't tell (web, or an APK from before this). */
  installed: number | null;
  latest: number | null;
  checking: boolean;
  checkedAt: number;
  error: string;
  dismissed: boolean;
};

let state: UpdateState = { installed: null, latest: null, checking: false, checkedAt: 0, error: '', dismissed: false };
const listeners = new Set<() => void>();
const set = (patch: Partial<UpdateState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

export const useAppUpdate = () => useSyncExternalStore(subscribe, () => state);

/** "Build 42" in the release notes → 42. */
export function parseBuild(body: string | null | undefined): number | null {
  const m = /\bBuild (\d+)\b/i.exec(body ?? '');
  return m ? Number(m[1]) : null;
}

export const hasUpdate = (s: Pick<UpdateState, 'installed' | 'latest'>) =>
  s.installed != null && s.latest != null && s.latest > s.installed;

export const isAndroidApp = () => Capacitor.isNativePlatform();

async function installedBuild(): Promise<number | null> {
  try {
    const n = Number((await CapApp.getInfo()).build);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null; // an APK from before the App plugin
  }
}

/** Looks up the newest APK. Safe to call often: it does nothing while a check is running. */
export async function checkForUpdate() {
  if (!isAndroidApp() || state.checking) return;
  set({ checking: true, error: '' });
  try {
    const installed = state.installed ?? (await installedBuild());
    const res = await fetch(RELEASE_API, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
    if (!res.ok) throw new Error(`GitHub said ${res.status}`);
    const latest = parseBuild(((await res.json()) as { body?: string }).body);
    set({ installed, latest, checkedAt: Date.now() });
  } catch (e) {
    set({ error: navigator.onLine ? (e as Error).message : 'No internet connection' });
  } finally {
    set({ checking: false });
  }
}

/**
 * Downloads the new APK. Android hands the link to the browser, which saves it and shows a
 * notification; tapping that installs the update over the old app and keeps your data.
 */
export function downloadUpdate() {
  window.location.href = APK_URL;
}

export const dismissUpdate = () => set({ dismissed: true });

/** Checks when the app opens and when it comes back to the front, at most every few hours. */
export function startUpdateChecks() {
  if (!isAndroidApp()) return;
  const maybe = () => {
    if (Date.now() - state.checkedAt > CHECK_EVERY) checkForUpdate();
  };
  maybe();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') maybe();
  });
}
