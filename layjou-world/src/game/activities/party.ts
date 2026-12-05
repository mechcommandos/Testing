/**
 * Party games of the festival island (1.4). Pibou runs the stand; the ten guests play along.
 * Nothing to read and no button to learn: every game is played by walking up to things.
 *
 *  - drinks: each guest wishes for a colour; fill the tray at the matching crate and bring it.
 *  - hide:   some guests hide around the island and peek out; walk up to them to find them.
 *  - conga:  touch the guests and they follow in a line; lead everybody to the dance floor.
 *  - bubbles: Pibou's machine blows soap bubbles; run and jump into them.
 *
 * Pure rules, tested without a scene. Nobody can lose: a wrong colour only makes the guest wait.
 */
export const PARTY_GAMES = ['drinks', 'hide', 'conga', 'bubbles'] as const;
export type PartyGame = (typeof PARTY_GAMES)[number];
export const PARTY_EMOJI: Record<PartyGame, string> = { drinks: '🥤', hide: '🙈', conga: '🎶', bubbles: '🫧' };

export const DRINKS = ['berry', 'mint', 'citrus'] as const;
export type Drink = (typeof DRINKS)[number];

/** Deterministic 0..1 from two integers. */
export function rand(seed: number, i: number): number {
  let h = (Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul((i | 0) + 0x632be5ab, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function shuffled<T>(list: readonly T[], seed: number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand(seed, i) * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

// ----- drinks -----

/** What each guest would like: the three colours come up as evenly as possible, in a shuffled order. */
export function drinkWishes(guests: readonly string[], seed: number): Record<string, Drink> {
  const order = shuffled(guests, seed);
  const out: Record<string, Drink> = {};
  order.forEach((g, i) => (out[g] = DRINKS[i % DRINKS.length]!));
  return out;
}

export interface Tray {
  drink: Drink | null;
  left: number;
}

export const emptyTray = (): Tray => ({ drink: null, left: 0 });
export const refill = (drink: Drink, size: number): Tray => ({ drink, left: size });

export type ServeResult = 'served' | 'empty' | 'wrong';
/** Offers the tray to a guest. Only the right colour is taken; nothing is lost otherwise. */
export function serve(tray: Tray, wish: Drink): { result: ServeResult; tray: Tray } {
  if (!tray.drink || tray.left <= 0) return { result: 'empty', tray };
  if (tray.drink !== wish) return { result: 'wrong', tray };
  const left = tray.left - 1;
  return { result: 'served', tray: { drink: left > 0 ? tray.drink : null, left } };
}

// ----- hide and seek -----

/** Picks `count` hiding places, far from each other (greedy farthest-point from a seeded start). */
export function hidingSpots(candidates: ReadonlyArray<{ x: number; z: number }>, count: number, seed: number): Array<{ x: number; z: number }> {
  if (!candidates.length) return [];
  const left = [...candidates];
  const out = [left.splice(Math.floor(rand(seed, 0) * left.length), 1)[0]!];
  while (out.length < count && left.length) {
    let best = 0;
    let bestD = -1;
    left.forEach((c, i) => {
      const d = Math.min(...out.map((o) => Math.hypot(o.x - c.x, o.z - c.z))) + rand(seed, i + out.length * 31) * 0.5;
      if (d > bestD) [best, bestD] = [i, d];
    });
    out.push(left.splice(best, 1)[0]!);
  }
  return out;
}

/** Who hides: `count` guests, a different pick each round. */
export const hiders = (guests: readonly string[], count: number, seed: number): string[] => shuffled(guests, seed).slice(0, Math.min(count, guests.length));

/** A hidden guest peeks out for a moment every few seconds: 0 (crouched) to 1 (standing). */
export function peek(seconds: number, index: number, every = 3.2, lasts = 0.9): number {
  const t = (seconds + index * 0.83) % every;
  if (t > lasts) return 0;
  return Math.sin((t / lasts) * Math.PI);
}

// ----- conga line -----

/**
 * The path the leader walked, newest point first. Followers stand on it, `gap` meters apart, so
 * the line bends where the child turned instead of cutting corners.
 */
export class Trail {
  private readonly points: Array<{ x: number; z: number }> = [];

  constructor(
    private readonly step = 0.2,
    private readonly maxLength = 40,
  ) {}

  push(x: number, z: number): void {
    const head = this.points[0];
    if (head && Math.hypot(head.x - x, head.z - z) < this.step) return;
    this.points.unshift({ x, z });
    const keep = Math.ceil(this.maxLength / this.step) + 2;
    if (this.points.length > keep) this.points.length = keep;
  }

  /** The point `back` meters behind the head along the path (the oldest point when the path is shorter). */
  at(back: number): { x: number; z: number } | null {
    if (!this.points.length) return null;
    let left = back;
    for (let i = 0; i + 1 < this.points.length; i++) {
      const a = this.points[i]!;
      const b = this.points[i + 1]!;
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      if (left <= d) {
        const k = d > 0 ? left / d : 0;
        return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
      }
      left -= d;
    }
    return { ...this.points[this.points.length - 1]! };
  }

  clear(): void {
    this.points.length = 0;
  }
}

// ----- bubbles -----

export interface Bubble {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  /** Middle height above the ground and how far it bobs around it. */
  mid: number;
  bob: number;
  phase: number;
  radius: number;
  hue: number;
}

export interface BubbleArea {
  /** Where the machine stands. */
  from: { x: number; z: number };
  center: { x: number; z: number };
  radius: number;
}

/** A new bubble leaves the machine towards a seeded point of the party field; one in three floats high (a jump). */
export function spawnBubble(n: number, seed: number, area: BubbleArea): Bubble {
  const a = rand(seed, n * 3) * Math.PI * 2;
  const r = Math.sqrt(rand(seed, n * 3 + 1)) * area.radius;
  const tx = area.center.x + Math.sin(a) * r;
  const tz = area.center.z + Math.cos(a) * r;
  const d = Math.max(0.01, Math.hypot(tx - area.from.x, tz - area.from.z));
  const speed = 0.7 + rand(seed, n * 3 + 2) * 0.6;
  const high = n % 3 === 2;
  return {
    x: area.from.x,
    y: 1.6,
    z: area.from.z,
    vx: ((tx - area.from.x) / d) * speed,
    vz: ((tz - area.from.z) / d) * speed,
    mid: high ? 2.1 : 1.1,
    bob: 0.25,
    phase: rand(seed, n * 7) * Math.PI * 2,
    radius: 0.32 + rand(seed, n * 5) * 0.16,
    hue: n % 4,
  };
}

/** Drifts a bubble; it turns back at the edge of the field. `groundY` is the ground under it. */
export function stepBubble(b: Bubble, dt: number, seconds: number, groundY: number, area: BubbleArea): void {
  b.x += b.vx * dt;
  b.z += b.vz * dt;
  const dx = b.x - area.center.x;
  const dz = b.z - area.center.z;
  const d = Math.hypot(dx, dz);
  if (d > area.radius && dx * b.vx + dz * b.vz > 0) {
    // Mirror the velocity on the edge of the circle.
    const nx = dx / d;
    const nz = dz / d;
    const dot = b.vx * nx + b.vz * nz;
    b.vx -= 2 * dot * nx;
    b.vz -= 2 * dot * nz;
  }
  const want = groundY + b.mid + Math.sin(seconds * 1.3 + b.phase) * b.bob;
  b.y += (want - b.y) * Math.min(1, dt * 1.5);
}

/** The child's body (feet at `feetY`, about 1.1 m tall) touches the bubble. */
export function pops(b: Bubble, player: { x: number; y: number; z: number }, reach: number): boolean {
  if (Math.hypot(b.x - player.x, b.z - player.z) > reach + b.radius) return false;
  return b.y - b.radius < player.y + 1.3 && b.y + b.radius > player.y - 0.1;
}

// ----- rewards -----

/** Today's prize for a game: turns through the list with the day, each game offset from the others. */
export function partyPrize(prizes: readonly string[], game: PartyGame, day: number): string {
  return prizes[(Math.max(1, day) + PARTY_GAMES.indexOf(game)) % prizes.length]!;
}
