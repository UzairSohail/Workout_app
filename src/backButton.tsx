import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';

/**
 * Android back button: close what's open on top first, then go back a page, and only leave the app
 * from Today. Sheets register a close handler with useBackClose; the newest one closes first.
 */
const closers: Array<{ close: () => void }> = [];

/** While mounted (and `active`), the Android back button calls `onClose` instead of leaving the page. */
export function useBackClose(onClose: () => void, active = true) {
  const ref = useRef(onClose);
  ref.current = onClose;
  useEffect(() => {
    if (!active) return;
    const entry = { close: () => ref.current() };
    closers.push(entry);
    return () => {
      const i = closers.indexOf(entry);
      if (i >= 0) closers.splice(i, 1);
    };
  }, [active]);
}

/** What one press of back does. Returns 'exit' when there is nothing left to go back to. */
export function backStep(opts: {
  closers: Array<{ close: () => void }>;
  openMenus: HTMLDetailsElement[];
  historyIndex: number;
  pathname: string;
  goBack: () => void;
  goHome: () => void;
}): 'closed' | 'back' | 'home' | 'exit' {
  const top = opts.closers[opts.closers.length - 1];
  if (top) {
    top.close();
    return 'closed';
  }
  if (opts.openMenus.length) {
    opts.openMenus.forEach((d) => (d.open = false));
    return 'closed';
  }
  if (opts.historyIndex > 0) {
    opts.goBack();
    return 'back';
  }
  if (opts.pathname !== '/') {
    opts.goHome();
    return 'home';
  }
  return 'exit';
}

/** Hooks the Android app's back button. Does nothing on the web, where the browser handles back. */
export function BackButton() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const path = useRef(pathname);
  path.current = pathname;

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let remove: (() => void) | undefined;
    let cancelled = false;
    CapApp.addListener('backButton', () => {
      const result = backStep({
        closers,
        openMenus: Array.from(document.querySelectorAll<HTMLDetailsElement>('details.menu[open]')),
        historyIndex: (window.history.state as { idx?: number } | null)?.idx ?? 0,
        pathname: path.current,
        goBack: () => navigate(-1),
        goHome: () => navigate('/', { replace: true }),
      });
      if (result === 'exit') CapApp.exitApp().catch(() => {});
    })
      .then((h) => {
        if (cancelled) h.remove();
        else remove = () => h.remove();
      })
      // An older APK without the App plugin keeps the system default.
      .catch(() => {});
    return () => {
      cancelled = true;
      remove?.();
    };
  }, [navigate]);

  return null;
}
