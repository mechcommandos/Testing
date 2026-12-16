import { Capacitor } from '@capacitor/core';

export type HapticStrength = 'light' | 'medium' | 'heavy';

/** One named vibration (controls.json > haptics.cues). */
export interface HapticCue {
  impact?: HapticStrength;
  notify?: 'success' | 'warning' | 'error';
  /** Plain vibration, in ms. */
  vibrate?: number;
  /** Web fallback: vibrate / pause / vibrate ... in ms. */
  web: number[];
}

export interface HapticRules {
  /** Two cues closer than this merge into one: only a stronger one still goes through. */
  minGapMs: number;
  cues: Record<string, HapticCue>;
}

const LOG_SIZE = 64;

let enabled = true;
let rules: HapticRules | null = null;
let lastAt = -Infinity;
let lastWeight = 0;
const log: string[] = [];
let sent = 0;
// Module namespace objects are not thenable, so caching the dynamic import itself is safe.
let plugin: typeof import('@capacitor/haptics') | null = null;

export function configureHaptics(next: HapticRules): void {
  rules = next;
}

export function setHaptics(on: boolean): void {
  enabled = on;
}

/** Names of the last vibrations really sent, oldest first (read by the tests). */
export function hapticLog(): string[] {
  return [...log];
}

/** Vibrations sent since the start (a tap that already made one does not get a second). */
export function hapticsSent(): number {
  return sent;
}

/** Strength of a cue: the time the motor runs on the web pattern (pauses sit at odd indexes). */
export function hapticWeight(cue: HapticCue): number {
  return cue.web.reduce((sum, ms, i) => (i % 2 === 0 ? sum + ms : sum), 0);
}

async function native(cue: HapticCue): Promise<void> {
  plugin ??= await import('@capacitor/haptics');
  const { Haptics, ImpactStyle, NotificationType } = plugin;
  if (cue.impact) {
    const style = cue.impact === 'heavy' ? ImpactStyle.Heavy : cue.impact === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light;
    await Haptics.impact({ style });
  } else if (cue.notify) {
    const type = cue.notify === 'success' ? NotificationType.Success : cue.notify === 'warning' ? NotificationType.Warning : NotificationType.Error;
    await Haptics.notification({ type });
  } else if (cue.vibrate !== undefined) {
    await Haptics.vibrate({ duration: cue.vibrate });
  }
}

/**
 * Plays a named vibration. Native: Capacitor Haptics; web: Vibration API where it exists.
 * Returns false when nothing was sent (setting off, unknown name, or too close to the previous one).
 */
export function haptic(name: string, now: number = performance.now()): boolean {
  const cue = rules?.cues[name];
  if (!enabled || !rules || !cue) return false;
  const weight = hapticWeight(cue);
  if (now - lastAt < rules.minGapMs && weight <= lastWeight) return false;
  lastAt = now;
  lastWeight = weight;
  sent++;
  log.push(name);
  if (log.length > LOG_SIZE) log.shift();
  if (Capacitor.isNativePlatform()) void native(cue).catch(() => undefined);
  else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(cue.web);
  return true;
}

/** Short impact feedback: the cue named after its strength. */
export function impact(strength: HapticStrength): void {
  haptic(strength);
}
