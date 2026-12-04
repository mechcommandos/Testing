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

/**
 * Hands a text file to the system share sheet (Files, Drive, mail…). The app WebViews cannot
 * download a blob, so on a phone this is the only way out for an exported save. Returns false on
 * the web (the caller downloads the file instead) or when the share sheet is closed.
 */
export async function shareTextFile(name: string, text: string): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
  try {
    await Share.share({ title: name, files: [uri] });
    return true;
  } catch {
    return false;
  }
}
