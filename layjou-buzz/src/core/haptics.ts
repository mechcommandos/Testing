import { Capacitor } from '@capacitor/core';

/** One touch of feedback: taps of rising weight, and the three "result" buzzes of the system. */
export type HapticKind = 'tick' | 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error';
/** One feedback, or a phrase: kinds separated by pauses in milliseconds (`['light', 90, 'heavy']`). */
export type HapticPattern = HapticKind | readonly (HapticKind | number)[];
export type HapticStrength = 'light' | 'medium';

/** Web fallback (Vibration API): milliseconds on, off, on… for each kind. */
const WEB: Record<HapticKind, readonly number[]> = {
  tick: [6],
  light: [12],
  medium: [22],
  heavy: [38],
  success: [14, 70, 26],
  warning: [24, 90, 24],
  error: [30, 60, 30, 60, 30],
};
/** Two feedbacks closer than this merge into one in the hand: the second is dropped. */
const MIN_GAP_MS = 35;

let enabled = true;
let last = -Infinity;
let busyUntil = -Infinity;
let timers: ReturnType<typeof setTimeout>[] = [];
// Module namespace objects are not thenable, so caching the dynamic import itself is safe.
let plugin: typeof import('@capacitor/haptics') | null = null;
let selecting = false;

export function setHaptics(on: boolean): void {
  enabled = on;
  if (!on) cancelHaptics();
}

/** Pure: when each feedback of a pattern fires, in ms from its start. */
export function hapticSteps(pattern: HapticPattern): Array<{ at: number; kind: HapticKind }> {
  const out: Array<{ at: number; kind: HapticKind }> = [];
  let at = 0;
  for (const step of typeof pattern === 'string' ? [pattern] : pattern) {
    if (typeof step === 'number') at += step;
    else out.push({ at, kind: step });
  }
  return out;
}

/** Pure: the same pattern for `navigator.vibrate` (on, off, on…); pauses never shrink below 10 ms. */
export function vibrationPattern(pattern: HapticPattern): number[] {
  const out: number[] = [];
  let cursor = 0;
  for (const { at, kind } of hapticSteps(pattern)) {
    if (out.length) out.push(Math.max(10, at - cursor));
    out.push(...WEB[kind]);
    cursor = Math.max(cursor, at) + WEB[kind].reduce((a, b) => a + b, 0);
  }
  return out;
}

async function fire(kind: HapticKind): Promise<void> {
  plugin ??= await import('@capacitor/haptics');
  const { Haptics, ImpactStyle, NotificationType } = plugin;
  if (kind === 'tick') {
    if (!selecting) {
      await Haptics.selectionStart();
      selecting = true;
    }
    await Haptics.selectionChanged();
  } else if (kind === 'light') await Haptics.impact({ style: ImpactStyle.Light });
  else if (kind === 'medium') await Haptics.impact({ style: ImpactStyle.Medium });
  else if (kind === 'heavy') await Haptics.impact({ style: ImpactStyle.Heavy });
  else await Haptics.notification({ type: kind === 'success' ? NotificationType.Success : kind === 'warning' ? NotificationType.Warning : NotificationType.Error });
}

/** Stops a phrase in progress (app sent to the background, vibrations switched off). */
export function cancelHaptics(): void {
  for (const t of timers) clearTimeout(t);
  timers = [];
  busyUntil = -Infinity;
  if (!Capacitor.isNativePlatform() && typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(0);
}

/**
 * Plays a feedback. Native: Capacitor Haptics (Taptic Engine, Android vibrator); web: Vibration
 * API where it exists. Single taps are dropped while a phrase plays or when they come too close
 * to the previous one, so a burst of events never turns into a buzz.
 */
export function haptic(pattern: HapticPattern, now = Date.now()): boolean {
  if (!enabled) return false;
  const steps = hapticSteps(pattern);
  if (!steps.length) return false;
  const phrase = steps.length > 1;
  if (!phrase && (now < busyUntil || now - last < MIN_GAP_MS)) return false;
  last = now;
  if (phrase) {
    cancelHaptics();
    busyUntil = now + steps[steps.length - 1]!.at + 60;
  }
  if (Capacitor.isNativePlatform()) {
    for (const s of steps) {
      if (s.at === 0) void fire(s.kind).catch(() => undefined);
      else timers.push(setTimeout(() => void fire(s.kind).catch(() => undefined), s.at));
    }
  } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(vibrationPattern(pattern));
  }
  return true;
}

/** Short impact feedback (touch buttons, celebrations). */
export function impact(strength: HapticStrength): void {
  haptic(strength);
}
