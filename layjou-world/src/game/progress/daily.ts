/**
 * Reasons to come back (0.19): things that change with the saved day. Everything is derived from
 * the day number, and what was already taken is remembered as short flags in the quest log's
 * `seen` list, so the save format does not change.
 */
import { SEASONS, type Season } from '../world/seasons';

/** The first day of each season is a festival. */
export function isFestival(day: number, daysPerSeason: number): boolean {
  return (Math.max(1, day) - 1) % Math.max(1, daysPerSeason) === 0;
}

/** Unique name of the festival of that day (season and year), or null on an ordinary day. */
export function festivalId(day: number, daysPerSeason: number): string | null {
  if (!isFestival(day, daysPerSeason)) return null;
  const n = Math.floor((Math.max(1, day) - 1) / Math.max(1, daysPerSeason));
  return `${SEASONS[n % SEASONS.length] as Season}:${Math.floor(n / SEASONS.length)}`;
}

const dailyPrefix = (key: string) => `daily:${key}:`;
export const dailyDone = (seen: readonly string[], key: string, day: number): boolean => seen.includes(`${dailyPrefix(key)}${day}`);
/** Marks a once-a-day thing as done today; older marks of the same thing are dropped. */
export function markDaily(seen: string[], key: string, day: number): void {
  const p = dailyPrefix(key);
  for (let i = seen.length - 1; i >= 0; i--) if (seen[i]!.startsWith(p)) seen.splice(i, 1);
  seen.push(`${p}${day}`);
}

function hash(a: number, b: number, c: number): number {
  let h = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663) ^ Math.imul(c | 0, 83492791)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/**
 * Where today's surprise waits: the same place all day, another one tomorrow. Candidates are tried
 * around `center` (between `near` and `far` meters) until `ok` accepts one (dry, free ground).
 */
export function surpriseSpot(day: number, seed: number, center: { x: number; z: number }, ok: (x: number, z: number) => boolean, near = 5, far = 18, tries = 24): { x: number; z: number } | null {
  for (let i = 0; i < tries; i++) {
    const a = hash(day, seed, i * 2) * Math.PI * 2;
    const r = near + hash(day, seed, i * 2 + 1) * (far - near);
    const x = center.x + Math.sin(a) * r;
    const z = center.z + Math.cos(a) * r;
    if (ok(x, z)) return { x, z };
  }
  return null;
}

/** Presents a friend still owes: one per friendship level reached (level 1 = first entry). */
export function friendGiftsDue(level: number, gifts: readonly string[], claimed: (level: number) => boolean): Array<{ level: number; item: string }> {
  const out: Array<{ level: number; item: string }> = [];
  for (let l = 1; l <= level && l <= gifts.length; l++) if (!claimed(l)) out.push({ level: l, item: gifts[l - 1]! });
  return out;
}
