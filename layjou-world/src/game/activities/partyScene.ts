import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Material } from '@babylonjs/core/Materials/material';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { CharacterRig } from '../player/rig';
import {
  DRINKS,
  PARTY_GAMES,
  Trail,
  drinkWishes,
  emptyTray,
  hiders,
  hidingSpots,
  peek,
  pops,
  refill,
  serve,
  spawnBubble,
  stepBubble,
  type Bubble,
  type BubbleArea,
  type Drink,
  type PartyGame,
  type Tray,
} from './party';

export interface PartyRules {
  tray: number;
  reach: number;
  crateReach: number;
  hide: { count: number; findRadius: number };
  conga: { gap: number; floor: [number, number]; floorRadius: number };
  bubbles: { goal: number; max: number; every: number; reach: number; fieldRadius: number };
  colors: Record<Drink, string>;
  bubbleColors: string[];
  sounds: { serve: string; wrong: string; refill: string; found: string; giggle: string; join: string; pop: string; win: string; start: string };
}

export interface PartyDeps {
  scene: Scene;
  material: Material;
  rules: PartyRules;
  /** Guest id → rig and home spot. */
  guests: ReadonlyArray<{ id: string; rig: CharacterRig; home: { x: number; z: number } }>;
  crates: Record<Drink, { x: number; z: number }>;
  stand: { x: number; z: number };
  ground: (x: number, z: number) => number;
  /** Dry, free ground a guest may stand on. */
  free: (x: number, z: number) => boolean;
  color: (key: string) => string;
  /** `felt: false` for sounds the guests make on their own (heard, not vibrated). */
  play: (sound: string, volume?: number, rate?: number, felt?: boolean) => void;
  burst: (kind: 'pickup' | 'heart', x: number, y: number, z: number, count: number) => void;
  onProgress: (game: PartyGame, done: number, total: number) => void;
  onWin: (game: PartyGame) => void;
  onEvent: (name: string) => void;
}

type GuestState = 'home' | 'waiting' | 'happy' | 'hidden' | 'found' | 'line';
interface Guest {
  id: string;
  rig: CharacterRig;
  home: { x: number; z: number };
  x: number;
  z: number;
  yaw: number;
  state: GuestState;
  wish: Drink | null;
  bubble: Mesh | null;
  /** Seconds before a wrong colour can be refused again (no sound spam). */
  cool: number;
  hop: number;
}

function paint(mesh: Mesh, hex: string): Mesh {
  const c = Color3.FromHexString(hex);
  const n = mesh.getTotalVertices();
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) out.set([c.r, c.g, c.b, 1], i * 4);
  mesh.setVerticesData(VertexBuffer.ColorKind, out);
  return mesh;
}

/** The living side of the party: guests, wish bubbles, soap bubbles and the dance floor. */
export class PartyIsland {
  game: PartyGame | null = null;
  tray: Tray = emptyTray();
  done = 0;
  total = 0;
  private readonly guests: Guest[];
  private readonly trail = new Trail();
  private readonly line: Guest[] = [];
  private readonly floor: Mesh;
  private readonly soap: Array<{ b: Bubble; mesh: Mesh }> = [];
  private readonly soapMaterials: StandardMaterial[];
  private spawned = 0;
  private spawnIn = 0;
  private round = 0;
  private cheer = 0;
  private lastCrate: Drink | null = null;
  private floorOpen = false;

  constructor(private readonly d: PartyDeps) {
    this.guests = d.guests.map((g) => ({ ...g, x: g.home.x, z: g.home.z, yaw: Math.atan2(-g.home.x, 2 - g.home.z), state: 'home', wish: null, bubble: null, cool: 0, hop: 0 }));
    this.floor = paint(CreateTorus('party-floor', { diameter: d.rules.conga.floorRadius * 2, thickness: 0.22, tessellation: 28 }, d.scene), d.color('butter'));
    this.floor.material = d.material;
    this.floor.isPickable = false;
    this.floor.setEnabled(false);
    this.soapMaterials = d.rules.bubbleColors.map((key, i) => {
      const m = new StandardMaterial(`soap-${i}`, d.scene);
      m.emissiveColor = Color3.FromHexString(d.color(key));
      m.disableLighting = true;
      m.alpha = 0.55;
      return m;
    });
    for (const g of this.guests) this.pose(g);
  }

  private get area(): BubbleArea {
    return { from: this.d.stand, center: { x: this.d.stand.x, z: this.d.stand.z + 6 }, radius: this.d.rules.bubbles.fieldRadius };
  }

  private pose(g: Guest, lift = 0, squash = 1): void {
    const root = g.rig.root;
    root.position.set(g.x, this.d.ground(g.x, g.z) + lift, g.z);
    root.rotationQuaternion = null;
    root.rotation.y = g.yaw;
    root.scaling.y = Math.abs(root.scaling.x) * squash;
  }

  private setWish(g: Guest, wish: Drink | null): void {
    g.wish = wish;
    g.bubble?.dispose();
    g.bubble = null;
    if (!wish) return;
    const b = paint(CreateSphere(`wish-${g.id}`, { diameter: 0.42, segments: 8 }, this.d.scene), this.d.color(this.d.rules.colors[wish]));
    b.material = this.d.material;
    b.isPickable = false;
    g.bubble = b;
  }

  start(game: PartyGame): void {
    this.stop();
    this.game = game;
    this.round++;
    this.done = 0;
    this.cheer = 0;
    const seed = this.round * 7919 + PARTY_GAMES.indexOf(game) * 131 + Math.floor(performance.now());
    const r = this.d.rules;
    if (game === 'drinks') {
      const wishes = drinkWishes(this.guests.map((g) => g.id), seed);
      for (const g of this.guests) {
        g.state = 'waiting';
        this.setWish(g, wishes[g.id]!);
      }
      this.total = this.guests.length;
      this.tray = emptyTray();
      this.lastCrate = null;
    } else if (game === 'hide') {
      const who = new Set(hiders(this.guests.map((g) => g.id), r.hide.count, seed));
      const spots = hidingSpots(this.hidingCandidates(), who.size, seed);
      let i = 0;
      for (const g of this.guests) {
        if (!who.has(g.id) || !spots[i]) continue;
        g.x = spots[i]!.x;
        g.z = spots[i]!.z;
        g.state = 'hidden';
        i++;
      }
      this.total = i;
    } else if (game === 'conga') {
      this.total = this.guests.length;
      this.trail.clear();
      this.line.length = 0;
      this.floorOpen = false;
      const [fx, fz] = r.conga.floor;
      this.floor.position.set(fx, this.d.ground(fx, fz) + 0.12, fz);
    } else {
      this.total = r.bubbles.goal;
      this.spawned = 0;
      this.spawnIn = 0;
    }
    this.d.play(r.sounds.start);
    this.d.onProgress(game, 0, this.total);
    this.d.onEvent(`party:start:${game}`);
  }

  /** Ends the current game without a prize: everybody goes back to their place. */
  stop(): void {
    this.game = null;
    this.tray = emptyTray();
    this.floor.setEnabled(false);
    this.line.length = 0;
    for (const s of this.soap) s.mesh.dispose();
    this.soap.length = 0;
    for (const g of this.guests) {
      this.setWish(g, null);
      g.x = g.home.x;
      g.z = g.home.z;
      g.state = 'home';
      g.hop = 0;
      this.pose(g);
    }
  }

  /** Behind the crates and the stand, at the foot of the garlands, and a ring further out. */
  private hidingCandidates(): Array<{ x: number; z: number }> {
    const out: Array<{ x: number; z: number }> = [];
    const c = { x: this.d.stand.x, z: this.d.stand.z + 5 };
    const behind = (p: { x: number; z: number }, by: number) => {
      const d = Math.max(0.01, Math.hypot(p.x - c.x, p.z - c.z));
      return { x: p.x + ((p.x - c.x) / d) * by, z: p.z + ((p.z - c.z) / d) * by };
    };
    for (const k of DRINKS) out.push(behind(this.d.crates[k], 1.5));
    out.push(behind(this.d.stand, 2.6));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      for (const r of [9, 12.5]) out.push({ x: c.x + Math.sin(a) * r, z: c.z + Math.cos(a) * r });
    }
    return out.filter((p) => this.d.free(p.x, p.z) && this.guests.every((g) => Math.hypot(g.home.x - p.x, g.home.z - p.z) > 2));
  }

  private progress(): void {
    if (!this.game) return;
    this.d.onProgress(this.game, this.done, this.total);
    if (this.done < this.total) return;
    const game = this.game;
    this.game = null;
    this.tray = emptyTray();
    this.floor.setEnabled(false);
    for (const s of this.soap) s.mesh.dispose();
    this.soap.length = 0;
    for (const g of this.guests) {
      this.setWish(g, null);
      g.state = 'happy';
    }
    this.cheer = 7;
    this.d.play(this.d.rules.sounds.win);
    this.d.onWin(game);
    this.d.onEvent(`party:win:${game}`);
  }

  update(dt: number, seconds: number, player: { x: number; y: number; z: number; grounded: boolean }): void {
    const r = this.d.rules;
    const near = (p: { x: number; z: number }) => Math.hypot(p.x - player.x, p.z - player.z);

    if (this.game === 'drinks') {
      // A crate fills the tray with its colour, once per visit.
      let at: Drink | null = null;
      for (const k of DRINKS) if (near(this.d.crates[k]) <= r.crateReach) at = k;
      if (at && at !== this.lastCrate && !(this.tray.drink === at && this.tray.left === r.tray)) {
        this.tray = refill(at, r.tray);
        this.d.play(r.sounds.refill);
        this.d.burst('pickup', this.d.crates[at].x, this.d.ground(this.d.crates[at].x, this.d.crates[at].z) + 1.2, this.d.crates[at].z, 8);
        this.d.onEvent(`party:refill:${at}`);
        this.d.onProgress('drinks', this.done, this.total);
      }
      this.lastCrate = at;
    }

    if (this.game === 'conga') {
      this.trail.push(player.x, player.z);
      const [fx, fz] = r.conga.floor;
      if (!this.floorOpen && this.line.length === this.guests.length) {
        this.floorOpen = true;
        this.floor.setEnabled(true);
        this.d.play(r.sounds.refill);
      }
      if (this.floorOpen) {
        this.floor.rotation.y = seconds;
        const pulse = 1 + Math.sin(seconds * 5) * 0.06;
        this.floor.scaling.set(pulse, 1, pulse);
        if (Math.hypot(fx - player.x, fz - player.z) <= r.conga.floorRadius) {
          this.done = this.total;
          this.progress();
        }
      }
    }

    if (this.game === 'bubbles') {
      this.spawnIn -= dt;
      if (this.spawnIn <= 0 && this.soap.length < r.bubbles.max) {
        this.spawnIn = r.bubbles.every;
        const b = spawnBubble(this.spawned++, this.round * 977, this.area);
        const mesh = CreateSphere(`soap-${this.spawned}`, { diameter: b.radius * 2, segments: 10 }, this.d.scene);
        mesh.material = this.soapMaterials[b.hue % this.soapMaterials.length]!;
        mesh.isPickable = false;
        this.soap.push({ b, mesh });
      }
      for (let i = this.soap.length - 1; i >= 0; i--) {
        const s = this.soap[i]!;
        stepBubble(s.b, dt, seconds, this.d.ground(s.b.x, s.b.z), this.area);
        const wob = 1 + Math.sin(seconds * 3 + s.b.phase) * 0.06;
        s.mesh.scaling.set(wob, 2 - wob, wob);
        s.mesh.position.set(s.b.x, s.b.y, s.b.z);
        if (!pops(s.b, player, r.bubbles.reach)) continue;
        this.d.play(r.sounds.pop, 0.9, 0.9 + (this.done % 6) * 0.12);
        this.d.burst('pickup', s.b.x, s.b.y, s.b.z, 10);
        s.mesh.dispose();
        this.soap.splice(i, 1);
        this.done++;
        this.d.onEvent('party:pop');
        this.progress();
        if (!this.game) return;
      }
    }

    this.cheer = Math.max(0, this.cheer - dt);
    for (const [i, g] of this.guests.entries()) {
      const d = near(g);
      g.cool = Math.max(0, g.cool - dt);
      let lift = 0;
      let squash = 1;
      let clip = 'chat';
      const face = () => (g.yaw = Math.atan2(player.x - g.x, player.z - g.z));

      if (g.state === 'happy') {
        clip = 'dance';
        lift = Math.abs(Math.sin(seconds * 6 + i)) * 0.18;
        if (this.cheer <= 0 && !this.game) {
          g.state = 'home';
          g.x = g.home.x;
          g.z = g.home.z;
        }
      } else if (g.state === 'waiting' && g.wish) {
        if (d < 5) face();
        if (d <= r.reach && g.cool <= 0) {
          const res = serve(this.tray, g.wish);
          this.tray = res.tray;
          if (res.result === 'served') {
            g.state = 'happy';
            this.setWish(g, null);
            this.done++;
            this.d.play(r.sounds.serve);
            this.d.burst('heart', g.x, this.d.ground(g.x, g.z) + 1.5, g.z, 8);
            this.d.onEvent(`party:served:${g.id}`);
            this.progress();
            if (!this.game) return;
          } else {
            g.cool = 1.6;
            g.hop = 1;
            if (res.result === 'wrong') {
              this.d.play(r.sounds.wrong, 0.7);
              this.d.onEvent(`party:wrong:${g.id}`);
            }
          }
        }
      } else if (g.state === 'hidden') {
        const up = peek(seconds, i);
        squash = 0.5 + up * 0.5;
        if (up > 0.95 && g.cool <= 0) {
          g.cool = 2;
          if (d < 14) this.d.play(r.sounds.giggle, Math.max(0.15, 0.7 - d / 22), 1.5, false);
        }
        if (d <= r.hide.findRadius) {
          g.state = 'found';
          g.hop = 1;
          face();
          this.done++;
          this.d.play(r.sounds.found);
          this.d.burst('heart', g.x, this.d.ground(g.x, g.z) + 1.5, g.z, 10);
          this.d.onEvent(`party:found:${g.id}`);
          this.progress();
          if (!this.game) return;
        }
      } else if (g.state === 'found') {
        clip = 'dance';
        face();
      } else if (g.state === 'line') {
        clip = 'dance';
        const at = this.trail.at((this.line.indexOf(g) + 1) * r.conga.gap);
        if (at) {
          const dx = at.x - g.x;
          const dz = at.z - g.z;
          const k = Math.min(1, dt * 6);
          if (Math.hypot(dx, dz) > 0.02) g.yaw = Math.atan2(dx, dz);
          g.x += dx * k;
          g.z += dz * k;
        }
        lift = Math.abs(Math.sin(seconds * 7 + this.line.indexOf(g) * 0.9)) * 0.14;
      } else if (this.game === 'conga' && g.state === 'home') {
        if (d < 5) face();
        if (d <= r.reach) {
          g.state = 'line';
          this.line.push(g);
          this.done = Math.min(this.line.length, this.total - 1);
          this.d.play(r.sounds.join, 0.9, 1 + this.line.length * 0.06);
          this.d.burst('pickup', g.x, this.d.ground(g.x, g.z) + 1.4, g.z, 8);
          this.d.onEvent(`party:join:${g.id}`);
          this.d.onProgress('conga', this.done, this.total);
        }
      } else if (d < 3.2) {
        // No game: a guest dances when the child comes close.
        face();
        clip = 'dance';
      }

      g.hop = Math.max(0, g.hop - dt * 2.5);
      lift += Math.sin(g.hop * Math.PI) * 0.35;
      if (!g.rig.play(clip)) g.rig.play('dance');
      this.pose(g, lift, squash);
      if (g.bubble) {
        const s = 1 + Math.sin(seconds * 4 + i) * 0.1 + g.hop * 0.5;
        g.bubble.scaling.setAll(s);
        g.bubble.position.set(g.x, this.d.ground(g.x, g.z) + 1.75 + Math.sin(seconds * 2 + i) * 0.06, g.z);
      }
    }
  }

  /** For tests and the debug hooks. */
  /**
   * Where guest `i` stands and whether the child bumps into it. Guests are solid like the other
   * characters, except while they follow in the conga line (they would trip the child up).
   */
  guestBody(i: number): { x: number; z: number; solid: boolean } | null {
    const g = this.guests[i];
    return g ? { x: g.x, z: g.z, solid: g.state !== 'line' } : null;
  }

  snapshot() {
    return {
      game: this.game,
      done: this.done,
      total: this.total,
      tray: { ...this.tray },
      guests: this.guests.map((g) => ({ id: g.id, x: g.x, z: g.z, state: g.state, wish: g.wish })),
      bubbles: this.soap.map((s) => ({ x: s.b.x, y: s.b.y, z: s.b.z })),
      floorOpen: this.floorOpen && this.game === 'conga',
    };
  }
}
