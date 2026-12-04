import { Capacitor } from '@capacitor/core';

export type HapticStrength = 'light' | 'medium';

let enabled = true;
// Module namespace objects are not thenable, so caching the dynamic import itself is safe.
let plugin: typeof import('@capacitor/haptics') | null = null;

export function setHaptics(on: boolean): void {
  enabled = on;
}

/** Short impact feedback. Native: Capacitor Haptics; web: Vibration API where it exists. */
export function impact(strength: HapticStrength): void {
  if (!enabled) return;
  if (Capacitor.isNativePlatform()) {
    void (async () => {
      plugin ??= await import('@capacitor/haptics');
      await plugin.Haptics.impact({ style: strength === 'light' ? plugin.ImpactStyle.Light : plugin.ImpactStyle.Medium });
    })().catch(() => undefined);
  } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(strength === 'light' ? 10 : 25);
  }
}
