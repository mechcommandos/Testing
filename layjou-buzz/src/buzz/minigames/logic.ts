import type { MinigameControl } from '../../data/buzzSchemas';

/**
 * Playora mini-games (D20), pure and deterministic: normalized coordinates (0..1, y down),
 * fixed time steps from the caller, a seeded random. There is no failure: a game ends when its
 * goal is reached; mistakes only cost stars (3 = no mistake), and the motif simply repeats.
 */
export type Tier = 0 | 1 | 2;

export interface Pointer {
  type: 'down' | 'move' | 'up';
  x: number;
  y: number;
}

export interface MiniGame {
  readonly control: MinigameControl;
  readonly tier: Tier;
  /** Goal reached. */
  readonly done: boolean;
  /** 0..1 toward the goal. */
  readonly progress: number;
  readonly mistakes: number;
  /** One-shot feedback since the last call (the view plays sounds and pops). */
  drainEvents(): GameEvent[];
  update(dt: number): void;
  pointer(p: Pointer): void;
}

export type GameEvent = 'good' | 'miss' | 'done' | 'beat';

/** Stars: never below one; mistakes are forgiven up to a small budget per tier. */
export function starsFor(mistakes: number): 1 | 2 | 3 {
  return mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
}

/** Small deterministic random (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

abstract class Base implements MiniGame {
  abstract readonly control: MinigameControl;
  mistakes = 0;
  done = false;
  protected events: GameEvent[] = [];
  constructor(
    readonly tier: Tier,
    protected readonly random: () => number,
  ) {}
  abstract get progress(): number;
  abstract update(dt: number): void;
  abstract pointer(p: Pointer): void;
  drainEvents(): GameEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }
  protected good(): void {
    this.events.push('good');
  }
  protected miss(): void {
    this.mistakes++;
    this.events.push('miss');
  }
  protected finish(): void {
    if (this.done) return;
    this.done = true;
    this.events.push('done');
  }
}

/** Pluie d'étoiles: move the gondola under falling stars; 3 notches to fill. */
export class StarRain extends Base {
  readonly control = 'drag_x' as const;
  static readonly GOAL = 3;
  static readonly SPEED = 0.32;
  static readonly REACH = 0.11;
  basket = 0.5;
  caught = 0;
  stars: { x: number; y: number }[] = [];
  private next = 0.4;
  private count = 0;

  get progress(): number {
    return this.caught / StarRain.GOAL;
  }

  /** Lane of the n-th star: one lane, two random lanes, or strict alternation. */
  laneX(n: number): number {
    if (this.tier === 0) return 0.5;
    if (this.tier === 1) return this.random() < 0.5 ? 0.3 : 0.7;
    return n % 2 === 0 ? 0.25 : 0.75;
  }

  update(dt: number): void {
    if (this.done) return;
    this.next -= dt;
    if (this.next <= 0 && this.stars.length < 2) {
      this.stars.push({ x: this.laneX(this.count++), y: -0.05 });
      this.next = 1.5;
    }
    for (const s of this.stars) s.y += StarRain.SPEED * dt;
    const keep: typeof this.stars = [];
    for (const s of this.stars) {
      if (s.y >= 0.85 && s.y < 0.95 && Math.abs(s.x - this.basket) < StarRain.REACH) {
        this.caught++;
        this.good();
      } else if (s.y >= 1.05) this.miss();
      else keep.push(s);
    }
    this.stars = keep;
    if (this.caught >= StarRain.GOAL) this.finish();
  }

  pointer(p: Pointer): void {
    if (p.type !== 'up') this.basket = Math.min(0.92, Math.max(0.08, p.x));
  }
}

/** Cosmo-karts: auto forward, slide sideways through the pennant gates to the finish line. */
export class Karts extends Base {
  readonly control = 'drag_x_auto_forward' as const;
  static readonly GATES = 6;
  static readonly SPEED = 0.25;
  static readonly HALF_GATE = 0.12;
  kart = 0.5;
  /** Track distance travelled, in screens. */
  distance = 0;
  passed = 0;
  gates: { at: number; x: number }[];

  constructor(tier: Tier, random: () => number) {
    super(tier, random);
    this.gates = Array.from({ length: Karts.GATES }, (_, i) => ({ at: 0.9 + i * 0.75, x: this.gateX(i) }));
  }

  gateX(i: number): number {
    if (this.tier === 0) return 0.5;
    if (this.tier === 1) return 0.5 + Math.sin(i * 1.1) * 0.25;
    return i % 2 === 0 ? 0.3 : 0.7;
  }

  get progress(): number {
    return this.passed / Karts.GATES;
  }

  update(dt: number): void {
    if (this.done) return;
    const before = this.distance;
    this.distance += Karts.SPEED * dt;
    for (const g of this.gates) {
      if (g.at > before && g.at <= this.distance) {
        if (Math.abs(this.kart - g.x) <= Karts.HALF_GATE) {
          this.passed++;
          this.good();
        } else {
          // The motif repeats: the same gate comes back a little further.
          this.miss();
          g.at = this.distance + 0.75;
        }
      }
    }
    if (this.passed >= Karts.GATES) this.finish();
  }

  pointer(p: Pointer): void {
    if (p.type !== 'up') this.kart = Math.min(0.9, Math.max(0.1, p.x));
  }
}

export const BUBBLE_SHAPES = ['round', 'heart', 'star'] as const;
export type BubbleShape = (typeof BUBBLE_SHAPES)[number];

/** Bulles en bouquet: tap the ring of each shape of the model bouquet, in order. */
export class Bubbles extends Base {
  readonly control = 'tap_ring' as const;
  static readonly RINGS: readonly { shape: BubbleShape; x: number; y: number }[] = [
    { shape: 'round', x: 0.22, y: 0.72 },
    { shape: 'heart', x: 0.5, y: 0.78 },
    { shape: 'star', x: 0.78, y: 0.72 },
  ];
  static readonly RADIUS = 0.12;
  readonly pattern: BubbleShape[];
  blown: BubbleShape[] = [];

  constructor(tier: Tier, random: () => number) {
    super(tier, random);
    const pick = () => BUBBLE_SHAPES[Math.floor(random() * BUBBLE_SHAPES.length)]!;
    // One shape (three times), two shapes, or a motif of three.
    if (tier === 0) {
      const s = pick();
      this.pattern = [s, s, s];
    } else if (tier === 1) {
      const a = pick();
      const b = BUBBLE_SHAPES.find((x) => x !== a)!;
      this.pattern = [a, b, a, b];
    } else this.pattern = [...BUBBLE_SHAPES].sort(() => random() - 0.5);
  }

  get progress(): number {
    return this.blown.length / this.pattern.length;
  }

  update(): void {}

  pointer(p: Pointer): void {
    if (p.type !== 'down' || this.done) return;
    const ring = Bubbles.RINGS.find((r) => Math.hypot(r.x - p.x, r.y - p.y) <= Bubbles.RADIUS);
    if (!ring) return;
    if (ring.shape === this.pattern[this.blown.length]) {
      this.blown.push(ring.shape);
      this.good();
      if (this.blown.length === this.pattern.length) this.finish();
    } else this.miss();
  }
}

/** Le pas des étoiles: tap the big star when the light marker reaches it. */
export class Rhythm extends Base {
  readonly control = 'tap_on_beat' as const;
  static readonly GOAL = 6;
  static readonly PERIOD = 1.2;
  static readonly WINDOW = 0.22;
  /** Seconds since start. */
  time = 0;
  hits = 0;
  private beatIndex = -1;
  private tapped = new Set<number>();

  /** Beats that expect a tap: all, every 4th silent, or answers on two beats (2 of every 3). */
  expects(beat: number): boolean {
    if (this.tier === 0) return true;
    if (this.tier === 1) return beat % 4 !== 3;
    return beat % 3 !== 2;
  }

  get progress(): number {
    return this.hits / Rhythm.GOAL;
  }

  /** 0..1 position of the marker toward the star for the current beat. */
  get phase(): number {
    return (this.time % Rhythm.PERIOD) / Rhythm.PERIOD;
  }

  get beat(): number {
    return Math.floor(this.time / Rhythm.PERIOD);
  }

  update(dt: number): void {
    if (this.done) return;
    this.time += dt;
    if (this.beat !== this.beatIndex) {
      this.beatIndex = this.beat;
      this.events.push('beat');
    }
  }

  pointer(p: Pointer): void {
    if (p.type !== 'down' || this.done) return;
    // The star is reached at the end of each period: the nearest arrival is the beat to answer.
    const arrival = Math.round(this.time / Rhythm.PERIOD);
    const off = Math.abs(this.time - arrival * Rhythm.PERIOD);
    const beat = arrival - 1;
    if (beat >= 0 && off <= Rhythm.WINDOW && this.expects(beat) && !this.tapped.has(beat)) {
      this.tapped.add(beat);
      this.hits++;
      this.good();
      if (this.hits >= Rhythm.GOAL) this.finish();
    } else this.miss();
  }
}

/** Broder le ciel: link the stars in the drawing's order, by sliding or by two taps. */
export class Constellation extends Base {
  readonly control = 'drag_or_two_taps' as const;
  static readonly REACH = 0.08;
  readonly points: { x: number; y: number }[];
  linked = 1;
  private dragging = false;

  constructor(tier: Tier, random: () => number) {
    super(tier, random);
    const base = [
      { x: 0.25, y: 0.62 },
      { x: 0.45, y: 0.3 },
      { x: 0.65, y: 0.6 },
      { x: 0.8, y: 0.32 },
      { x: 0.55, y: 0.82 },
    ].slice(0, tier === 0 ? 3 : 5);
    // Tier 3: the same figure, turned around the centre.
    const a = tier === 2 ? 0.6 + random() * 0.6 : 0;
    this.points = base.map((p) => ({
      x: 0.5 + (p.x - 0.5) * Math.cos(a) - (p.y - 0.55) * Math.sin(a),
      y: 0.55 + (p.x - 0.5) * Math.sin(a) + (p.y - 0.55) * Math.cos(a),
    }));
  }

  get progress(): number {
    return (this.linked - 1) / (this.points.length - 1);
  }

  update(): void {}

  private hit(p: Pointer): number {
    return this.points.findIndex((q) => Math.hypot(q.x - p.x, q.y - p.y) <= Constellation.REACH);
  }

  pointer(p: Pointer): void {
    if (this.done) return;
    const i = this.hit(p);
    if (p.type === 'down') {
      // Touching the last linked star starts a slide; touching the next one links it (two taps).
      this.dragging = i === this.linked - 1;
      if (i === this.linked) this.link();
      else if (i >= 0 && i !== this.linked - 1) this.miss();
    } else if (p.type === 'move') {
      if (this.dragging && i === this.linked) this.link();
    } else this.dragging = false;
  }

  private link(): void {
    this.linked++;
    this.good();
    if (this.linked >= this.points.length) this.finish();
  }
}

export function createGame(control: MinigameControl, tier: Tier, seed: number): MiniGame {
  const random = rng(seed);
  switch (control) {
    case 'drag_x':
      return new StarRain(tier, random);
    case 'drag_x_auto_forward':
      return new Karts(tier, random);
    case 'tap_ring':
      return new Bubbles(tier, random);
    case 'tap_on_beat':
      return new Rhythm(tier, random);
    case 'drag_or_two_taps':
      return new Constellation(tier, random);
  }
}
