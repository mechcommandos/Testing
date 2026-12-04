import { Capacitor } from '@capacitor/core';

/**
 * Native-only setup. Plugins are imported lazily so the web build does not pay for them.
 * `onActive(false)` when the app goes to the background (home button, call, screen locked),
 * `onActive(true)` when it comes back. On the web, the page visibility plays the same part.
 */
export async function initPlatform(onActive: (active: boolean) => void = () => undefined): Promise<void> {
  document.addEventListener('visibilitychange', () => onActive(document.visibilityState === 'visible'));
  if (!Capacitor.isNativePlatform()) return;
  const [{ ScreenOrientation }, { App }] = await Promise.all([
    import('@capacitor/screen-orientation'),
    import('@capacitor/app'),
  ]);
  await ScreenOrientation.lock({ orientation: 'landscape' }).catch(() => undefined);
  await App.addListener('backButton', ({ canGoBack }) => {
    if (!canGoBack) void App.minimizeApp();
  });
  await App.addListener('appStateChange', ({ isActive }) => onActive(isActive));
}
