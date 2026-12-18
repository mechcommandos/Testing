import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import type { Material } from '@babylonjs/core/Materials/material';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';

/**
 * 1.10: the park's Ferris wheel, built in code (the old model was one fused mesh that could not turn).
 * Two rims joined by spokes turn around a hub; the cars hang from the rims and stay level; coloured
 * bulbs run along the rims and light up at dusk. Broken, it has a few cars left, drab colours and
 * does not turn. Repaired, it turns slowly by itself, and carries the player in a car during the ride.
 *
 * Everything is in meters in the wheel's own frame: x along the wheel, y up, z across it (the rims are
 * at z = ±gap); the wheel's node carries its place, turn and size in the world.
 */
export interface WheelShape {
  /** Rim radius. */
  radius: number;
  /** Height of the hub above the ground. */
  hub: number;
  /** Half the distance between the two rims. */
  gap: number;
  /** How far a car's floor hangs below its pivot on the rim. */
  drop: number;
  /** Number of cars (even, so the bulbs alternate cleanly). */
  cars: number;
  /** Bulbs on each rim. */
  bulbs: number;
}

export const WHEEL: WheelShape = { radius: 3.6, hub: 5.9, gap: 0.55, drop: 2.1, cars: 8, bulbs: 24 };

/** Radians per second of the repaired wheel left alone: a turn in about 70 seconds. */
export const WHEEL_IDLE_SPEED = (Math.PI * 2) / 70;

/** Cars that are still there on the broken wheel. */
export const RUIN_CARS: readonly number[] = [0, 3, 5];

/** Where car `k` hangs on the rim (its pivot), for a wheel turned by `angle` (0 puts car 0 at the very bottom). */
export function carPivot(shape: WheelShape, angle: number, k: number): { x: number; y: number } {
  const a = angle + (k * Math.PI * 2) / shape.cars;
  return { x: shape.radius * Math.sin(a), y: shape.hub - shape.radius * Math.cos(a) };
}

/** Where a rider stands in car `k`: the middle of its floor. */
export function carSeat(shape: WheelShape, angle: number, k: number): { x: number; y: number; z: number } {
  const p = carPivot(shape, angle, k);
  return { x: p.x, y: p.y - shape.drop + 0.05, z: 0 };
}

/** The car that is nearest the ground when the wheel is turned by `angle`. */
export function lowestCar(shape: WheelShape, angle: number): number {
  let best = 0;
  let low = Infinity;
  for (let k = 0; k < shape.cars; k++) {
    const y = carPivot(shape, angle, k).y;
    if (y < low - 1e-9) {
      low = y;
      best = k;
    }
  }
  return best;
}

/** 0 by day, 1 in the dark: the bulbs fade in as the daylight drops from `from` to `to`. */
export function bulbGlow(daylight: number, from = 0.55, to = 0.3): number {
  return Math.max(0, Math.min(1, (from - daylight) / Math.max(1e-6, from - to)));
}

function paint(mesh: Mesh, hex: string): Mesh {
  const c = Color3.FromHexString(hex);
  const n = mesh.getTotalVertices();
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) out.set([c.r, c.g, c.b, 1], i * 4);
  mesh.setVerticesData(VertexBuffer.ColorKind, out);
  return mesh;
}

/** A thin cylinder between two points. */
function rod(scene: Scene, a: Vector3, b: Vector3, diameter: number, hex: string, sides = 6): Mesh {
  const d = b.subtract(a);
  const length = Math.max(1e-4, d.length());
  const m = CreateCylinder('wheel-rod', { height: length, diameter, tessellation: sides }, scene);
  m.position = a.add(b).scale(0.5);
  m.rotationQuaternion = Quaternion.FromUnitVectorsToRef(Vector3.Up(), d.scale(1 / length), new Quaternion());
  return paint(m, hex);
}

const merge = (parts: Mesh[], name: string, material: Material, parent: TransformNode): Mesh => {
  for (const p of parts) p.computeWorldMatrix(true);
  const m = Mesh.MergeMeshes(parts, true, true)!;
  m.name = name;
  m.material = material;
  m.parent = parent;
  m.isPickable = false;
  return m;
};

export class FerrisWheel {
  readonly root: TransformNode;
  readonly shape: WheelShape;
  private rotor!: TransformNode;
  private frame: Mesh[] = [];
  private cars: Array<{ k: number; mesh: Mesh }> = [];
  private bulbMaterials: StandardMaterial[] = [];
  /** Turn of the rims, radians. */
  angle = 0.35;
  private restoredNow = false;
  private ride: { car: number; base: number } | null = null;
  private clock = 0;
  /** 0..1, how lit the bulbs are (for tests). */
  glow = 0;

  constructor(
    private readonly scene: Scene,
    private readonly toon: Material,
    private readonly color: (key: string) => string,
    private readonly calm: () => boolean = () => false,
    shape: WheelShape = WHEEL,
  ) {
    this.shape = shape;
    this.root = new TransformNode('ferris-wheel', scene);
    this.build(false);
  }

  get restored(): boolean {
    return this.restoredNow;
  }

  /** The broken wheel is replaced by the repaired one (the same place, turn and size). */
  restore(): void {
    if (this.restoredNow) return;
    this.build(true);
  }

  private build(restored: boolean): void {
    this.restoredNow = restored;
    for (const m of [...this.frame, ...this.cars.map((c) => c.mesh)]) m.dispose();
    for (const m of this.bulbMaterials) m.dispose();
    // The rims and the bulbs hang from the rotor: disposing it takes them away.
    this.rotor?.dispose();
    this.frame = [];
    this.cars = [];
    this.bulbMaterials = [];
    const { scene, shape: s } = this;
    const c = this.color;
    const body = restored ? c('drift') : c('stone');
    const trim = restored ? c('candy') : c('plum');
    const wood = restored ? c('wood') : c('bark');
    const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

    // The frame: two leaning legs on each side, a footing under each, and the hub between the two rims.
    const legs: Mesh[] = [];
    for (const z of [-s.gap, s.gap]) {
      for (const x of [-3.1, 3.1]) {
        legs.push(rod(scene, V(x, 0.1, z * 1.6), V(0, s.hub, z), 0.26, wood, 7));
        const foot = CreateBox('wheel-foot', { width: 0.7, height: 0.22, depth: 0.55 }, scene);
        foot.position.set(x, 0.11, z * 1.6);
        legs.push(paint(foot, c('stone')));
      }
    }
    legs.push(rod(scene, V(0, s.hub, -s.gap - 0.35), V(0, s.hub, s.gap + 0.35), 0.5, wood, 9));
    for (const z of [-s.gap - 0.38, s.gap + 0.38]) legs.push(rod(scene, V(0, s.hub, z - Math.sign(z) * 0.04), V(0, s.hub, z + Math.sign(z) * 0.04), 0.78, trim, 10));
    this.frame.push(merge(legs, 'wheel-frame', this.toon, this.root));

    // The rotor: both rims (outer and inner), spokes, and one axle per car.
    this.rotor = new TransformNode('wheel-rotor', scene);
    this.rotor.parent = this.root;
    this.rotor.position.set(0, s.hub, 0);
    const spokes: Mesh[] = [];
    const around = (r: number, i: number) => {
      const a = (i * Math.PI * 2) / (s.cars * 3);
      return { x: r * Math.sin(a), y: -r * Math.cos(a) };
    };
    const segments = s.cars * 3;
    for (const z of [-s.gap, s.gap]) {
      for (const [r, thick, hex] of [[s.radius, 0.17, body], [s.radius * 0.55, 0.09, trim]] as const) {
        for (let i = 0; i < segments; i++) {
          const a = around(r, i);
          const b = around(r, i + 1);
          spokes.push(rod(scene, V(a.x, a.y, z), V(b.x, b.y, z), thick, hex, 6));
        }
      }
      const gone = restored ? -1 : 1;
      for (let k = 0; k < s.cars; k++) {
        if (k === gone) continue;
        const a = (k * Math.PI * 2) / s.cars;
        spokes.push(rod(scene, V(0, 0, z), V(s.radius * Math.sin(a), -s.radius * Math.cos(a), z), 0.1, wood, 5));
      }
    }
    for (let k = 0; k < s.cars; k++) {
      const a = (k * Math.PI * 2) / s.cars;
      spokes.push(rod(scene, V(s.radius * Math.sin(a), -s.radius * Math.cos(a), -s.gap), V(s.radius * Math.sin(a), -s.radius * Math.cos(a), s.gap), 0.12, wood, 6));
    }
    merge(spokes, 'wheel-rims', this.toon, this.rotor);

    // The cars: a roof, four posts, a floor and low walls, each its own mesh so it can stay level.
    const roofs = restored ? ['candy', 'lagoon', 'butter', 'coral', 'mint', 'lavender', 'peach', 'rose'] : ['stone', 'plum', 'drift'];
    const present = restored ? [...Array(s.cars).keys()] : RUIN_CARS;
    present.forEach((k, n) => {
      const parts: Mesh[] = [];
      const roof = CreateCylinder('car-roof', { height: 0.38, diameterTop: 0.08, diameterBottom: 1.85, tessellation: 12 }, scene);
      roof.position.y = -0.31;
      parts.push(paint(roof, c(roofs[n % roofs.length]!)));
      parts.push(rod(scene, V(0, 0, 0), V(0, -0.15, 0), 0.1, wood, 6));
      for (const [x, z] of [[-0.66, -0.46], [0.66, -0.46], [-0.66, 0.46], [0.66, 0.46]] as const) parts.push(rod(scene, V(x, -0.5, z), V(x, -s.drop, z), 0.07, wood, 5));
      const floor = CreateBox('car-floor', { width: 1.6, height: 0.1, depth: 1.14 }, scene);
      floor.position.y = -s.drop - 0.05;
      parts.push(paint(floor, wood));
      for (const z of [-0.54, 0.54]) {
        const wall = CreateBox('car-wall', { width: 1.6, height: 0.42, depth: 0.06 }, scene);
        wall.position.set(0, -s.drop + 0.21, z);
        parts.push(paint(wall, restored ? c('cream') : c('sand')));
      }
      for (const x of [-0.77, 0.77]) {
        const wall = CreateBox('car-wall', { width: 0.06, height: 0.42, depth: 1.14 }, scene);
        wall.position.set(x, -s.drop + 0.21, 0);
        parts.push(paint(wall, restored ? c('cream') : c('sand')));
      }
      this.cars.push({ k, mesh: merge(parts, `wheel-car-${k}`, this.toon, this.root) });
    });

    // Bulbs on the outer face of both rims: two materials so they can take turns lighting up.
    if (restored) {
      const sets: Mesh[][] = [[], []];
      for (const z of [-s.gap, s.gap]) {
        for (let i = 0; i < s.bulbs; i++) {
          const a = (i * Math.PI * 2) / s.bulbs;
          const bulb = CreateSphere('wheel-bulb', { diameter: 0.24, segments: 4 }, scene);
          bulb.position.set((s.radius + 0.14) * Math.sin(a), -(s.radius + 0.14) * Math.cos(a), z);
          sets[i % 2]!.push(bulb);
        }
      }
      sets.forEach((parts, n) => {
        const mat = new StandardMaterial(`wheel-bulbs-${n}`, scene);
        mat.disableLighting = true;
        merge(parts, `wheel-bulbs-${n}`, mat, this.rotor);
        this.bulbMaterials.push(mat);
      });
    }
    this.place();
    this.light(0);
  }

  /** Puts the cars on the rim for the current turn. */
  private place(): void {
    this.rotor.rotation.z = this.angle;
    for (const { k, mesh } of this.cars) {
      const p = carPivot(this.shape, this.angle, k);
      mesh.position.set(p.x, p.y, 0);
    }
  }

  private light(daylight: number): void {
    this.glow = bulbGlow(daylight);
    const off = Color3.FromHexString(this.color('cream')).scale(0.7);
    const on = Color3.FromHexString(this.color('butter'));
    // The two sets take turns; calm animations keep them steady.
    const swing = this.calm() ? 0.5 : 0.5 + 0.5 * Math.sin(this.clock * 3);
    this.bulbMaterials.forEach((m, n) => {
      const turn = n === 0 ? swing : 1 - swing;
      Color3.LerpToRef(off, on, this.glow * (0.45 + 0.55 * turn), m.emissiveColor);
    });
  }

  /** Called every frame: the repaired wheel turns by itself (unless carrying someone) and its bulbs follow the daylight. */
  update(dt: number, daylight: number): void {
    this.clock += dt;
    if (this.restoredNow && !this.ride && !this.calm()) this.angle = (this.angle + dt * WHEEL_IDLE_SPEED) % (Math.PI * 2);
    this.place();
    if (this.restoredNow) this.light(daylight);
  }

  /** Starts a ride: the rider takes the car nearest the ground, which is returned. */
  beginRide(): number {
    const car = lowestCar(this.shape, this.angle);
    this.ride = { car, base: this.angle };
    return car;
  }

  /** While riding, the wheel is turned by `spin` radians from where it was when the ride began. */
  rideSpin(spin: number): void {
    if (this.ride) this.angle = this.ride.base + spin;
  }

  /** Ends the ride at the same place it began, then the wheel goes on turning by itself. */
  endRide(): void {
    if (this.ride) this.angle = this.ride.base;
    this.ride = null;
  }

  get riding(): boolean {
    return this.ride !== null;
  }

  /** World position of the seat in car `k` (the wheel's node carries its place, turn and size). */
  seatWorld(k: number): Vector3 {
    this.root.computeWorldMatrix(true);
    const s = carSeat(this.shape, this.angle, k);
    return Vector3.TransformCoordinates(new Vector3(s.x, s.y, s.z), this.root.getWorldMatrix());
  }

  dispose(): void {
    this.root.dispose();
    for (const m of this.bulbMaterials) m.dispose();
  }
}
