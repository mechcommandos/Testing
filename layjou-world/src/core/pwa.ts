import { Capacitor } from '@capacitor/core';

/**
 * Installs the service worker on the web build (offline play, home-screen install). Not in the
 * native apps (their files are already local) nor in development (Vite serves fresh modules).
 * `?nosw` disables it, e.g. for debugging a stale cache.
 */
export async function registerServiceWorker(): Promise<'registered' | 'skipped' | 'failed'> {
  if (!import.meta.env.PROD || Capacitor.isNativePlatform() || !('serviceWorker' in navigator)) return 'skipped';
  if (new URLSearchParams(location.search).has('nosw')) return 'skipped';
  try {
    await navigator.serviceWorker.register('./sw.js', { scope: './' });
    return 'registered';
  } catch {
    return 'failed';
  }
}
