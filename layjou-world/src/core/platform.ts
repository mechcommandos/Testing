import { Capacitor } from '@capacitor/core';

/** Native-only setup. Plugins are imported lazily so the web build does not pay for them. */
export async function initPlatform(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const [{ ScreenOrientation }, { App }] = await Promise.all([
    import('@capacitor/screen-orientation'),
    import('@capacitor/app'),
  ]);
  await ScreenOrientation.lock({ orientation: 'landscape' }).catch(() => undefined);
  await App.addListener('backButton', ({ canGoBack }) => {
    if (!canGoBack) void App.minimizeApp();
  });
}
