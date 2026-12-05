import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateDisc } from '@babylonjs/core/Meshes/Builders/discBuilder';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Constants } from '@babylonjs/core/Engines/constants';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { BoxCollider } from '../player/controller';
import type { LampPool } from '../../shaders/lamps';

/**
 * 1.4: four stadium floodlights around the party field of the festival island. They switch on one
 * after the other at dusk and light the ground, the guests and the dance floor until dawn (the
 * light itself is a pool added in the shaders, see shaders/lamps.ts); a soft beam shows where
 * each one points. Built from primitives: one mesh for the masts, one for the lamps, one for the beams.
 */
export interface FloodlightRules {
  /** Foot of each mast, then the ground point it lights (x, z). */
  spots: Array<[number, number]>;
  aims: Array<[number, number]>;
  height: number;
  /** Radius of the pool of light on the ground, meters. */
  radius: number;
  /** Light added at the middle of a pool (1 = back to daylight brightness). */
  strength: number;
  /** Palette keys. */
  colors: { mast: string; head: string; base: string; light: string };
  /** On while the daylight is below this (0 = night, 1 = noon). */
  onBelow: number;
  /** Seconds between two lights switching on, and to reach full power. */
  stagger: number;
  fade: number;
  /** Opacity of the beams at full power. */
  beam: number;
}

/** 0..1 power of light `i` after `seconds` of dark (staggered start, linear fade). */
export function floodPower(seconds: number, i: number, stagger: number, fade: number): number {
  return Math.max(0, Math.min(1, (seconds - i * stagger) / Math.max(0.01, fade)));
}

function paint(mesh: Mesh, hex: string): Mesh {
  const c = Color3.FromHexString(hex);
  const n = mesh.getTotalVertices();
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) out.set([c.r, c.g, c.b, 1], i * 4);
  mesh.setVerticesData(VertexBuffer.ColorKind, out);
  return mesh;
}

const beamVertex = `
precision highp float;
attribute vec3 position, normal;
attribute vec2 uv;
uniform mat4 world, worldViewProjection;
varying vec3 vWorld, vNormal;
varying float vAlong;
void main(){
  vWorld = (world * vec4(position, 1.0)).xyz;
  vNormal = normalize(mat3(world) * normal);
  vAlong = uv.y;
  gl_Position = worldViewProjection * vec4(position, 1.0);
}`;
const beamFragment = `
precision highp float;
varying vec3 vWorld, vNormal;
varying float vAlong;
uniform vec3 color, eye;
uniform float power;
void main(){
  // Soft edges (the cone fades where it is seen side-on) and fading away from the lamp.
  float facing = abs(dot(normalize(vNormal), normalize(eye - vWorld)));
  float a = power * pow(facing, 1.6) * mix(0.25, 1.0, vAlong);
  gl_FragColor = vec4(color * a, a);
}`;

export class Floodlights {
  readonly colliders: BoxCollider[] = [];
  readonly pools: LampPool[] = [];
  private readonly lights: Array<{ lamp: StandardMaterial; beam: ShaderMaterial; beamMesh: Mesh }> = [];
  private readonly off: Color3;
  private readonly on: Color3;
  private dark = 0;
  /** Power of each light, 0..1 (for tests and the sound of the switch). */
  readonly power: number[];
  private onBefore = false;

  constructor(
    scene: Scene,
    private readonly rules: FloodlightRules,
    ground: (x: number, z: number) => number,
    toon: ShaderMaterial,
    color: (key: string) => string,
    parent: TransformNode,
  ) {
    const masts: Mesh[] = [];
    const nodes: TransformNode[] = [];
    const merge = (parts: Mesh[], name: string) => {
      for (const p of parts) p.computeWorldMatrix(true);
      const m = Mesh.MergeMeshes(parts, true, true)!;
      m.name = name;
      m.parent = parent;
      m.isPickable = false;
      return m;
    };
    const light = Color3.FromHexString(color(rules.colors.light));
    this.on = light;
    this.off = Color3.FromHexString(color(rules.colors.head)).scale(0.6).add(new Color3(0.25, 0.25, 0.25));
    this.power = rules.spots.map(() => 0);
    const h = rules.height;
    rules.spots.forEach(([x, z], i) => {
      const [ax, az] = rules.aims[i] ?? [0, 0];
      const y0 = ground(x, z);
      const aimY = ground(ax, az);
      const base = CreateCylinder('flood-base', { height: 0.5, diameterTop: 0.6, diameterBottom: 0.8, tessellation: 10 }, scene);
      base.position.set(x, y0 + 0.2, z);
      masts.push(paint(base, color(rules.colors.base)));
      const mast = CreateCylinder('flood-mast', { height: h, diameterTop: 0.16, diameterBottom: 0.28, tessellation: 10 }, scene);
      mast.position.set(x, y0 + h / 2, z);
      masts.push(paint(mast, color(rules.colors.mast)));
      // The head looks at the middle of its pool, tilted down.
      const head = new TransformNode('flood-head', scene);
      head.position.set(x, y0 + h + 0.55, z);
      head.lookAt(new Vector3(ax, aimY, az));
      const panel = CreateBox('flood-panel', { width: 2.0, height: 1.3, depth: 0.24 }, scene);
      panel.parent = head;
      masts.push(paint(panel, color(rules.colors.head)));
      const bar = CreateBox('flood-bar', { width: 0.14, height: 0.9, depth: 0.14 }, scene);
      bar.parent = head;
      bar.position.set(0, -0.75, -0.1);
      masts.push(paint(bar, color(rules.colors.head)));
      const lamps: Mesh[] = [];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const lamp = CreateDisc('flood-lamp', { radius: 0.25, tessellation: 14, sideOrientation: Mesh.DOUBLESIDE }, scene);
          lamp.parent = head;
          lamp.position.set((c - 1) * 0.6, (r - 0.5) * 0.6, 0.13);
          lamps.push(lamp);
        }
      }
      // Beam: a long soft cone from the lamps to the ground.
      const from = head.position;
      const to = new Vector3(ax, aimY, az);
      const length = Vector3.Distance(from, to);
      const holder = new TransformNode('flood-beam', scene);
      holder.position.copyFrom(from);
      holder.lookAt(to);
      const cone = CreateCylinder('flood-cone', { height: length, diameterTop: 1.6, diameterBottom: rules.radius * 0.9, tessellation: 20, cap: Mesh.NO_CAP }, scene);
      cone.parent = holder;
      // The cylinder's top (y+) is at the lamp, its wide bottom on the ground.
      cone.rotation.x = -Math.PI / 2;
      cone.position.z = length / 2;
      head.computeWorldMatrix(true);
      holder.computeWorldMatrix(true);
      nodes.push(head, holder);
      const lampMesh = merge(lamps, `floodlight-lamps-${i}`);
      const lamp = new StandardMaterial(`floodlight-lamps-${i}`, scene);
      lamp.disableLighting = true;
      lamp.emissiveColor = this.off.clone();
      lampMesh.material = lamp;
      const beamMesh = merge([cone], `floodlight-beam-${i}`);
      const beam = new ShaderMaterial(`floodlight-beam-${i}`, scene, { vertexSource: beamVertex, fragmentSource: beamFragment }, {
        attributes: ['position', 'normal', 'uv'],
        uniforms: ['world', 'worldViewProjection', 'color', 'eye', 'power'],
        needAlphaBlending: true,
      });
      beam.alphaMode = Constants.ALPHA_ADD;
      beam.backFaceCulling = false;
      beam.disableDepthWrite = true;
      beam.setColor3('color', light);
      beam.setFloat('power', 0);
      beam.setVector3('eye', Vector3.Zero());
      beamMesh.material = beam;
      beamMesh.setEnabled(false);
      for (const m of [lampMesh, beamMesh]) m.freezeWorldMatrix();
      this.lights.push({ lamp, beam, beamMesh });
      this.colliders.push({ id: `floodlight-${i}`, minX: x - 0.4, maxX: x + 0.4, minZ: z - 0.4, maxZ: z + 0.4, minY: y0 - 1, maxY: y0 + h + 1.2, climbable: false });
      this.pools.push({ x: ax, y: aimY, z: az, radius: rules.radius, color: { r: light.r, g: light.g, b: light.b }, strength: 0 });
    });
    const mastMesh = merge(masts, 'floodlight-masts');
    mastMesh.material = toon;
    // Built in place: nothing moves any more.
    mastMesh.freezeWorldMatrix();
    for (const n of nodes) n.dispose();
  }

  /** True once every light has switched on (or is on its way). */
  get lit(): boolean {
    return this.onBefore;
  }

  /**
   * Follows the clock: dark → the lights come on one by one; light → they go off together.
   * Returns true on the frame the lights start switching on (a sound can mark it).
   */
  update(dt: number, daylight: number, eye: Vector3): boolean {
    const night = daylight < this.rules.onBelow;
    const started = night && !this.onBefore;
    this.onBefore = night;
    this.dark = night ? this.dark + dt : Math.max(0, Math.min(this.dark, this.rules.fade) - dt);
    this.lights.forEach((l, i) => {
      const p = night ? floodPower(this.dark, i, this.rules.stagger, this.rules.fade) : Math.min(this.power[i]!, floodPower(this.dark, 0, 0, this.rules.fade));
      this.power[i] = p;
      this.pools[i]!.strength = p * this.rules.strength;
      Color3.LerpToRef(this.off, this.on, p, l.lamp.emissiveColor);
      l.beamMesh.setEnabled(p > 0.01);
      l.beam.setFloat('power', p * this.rules.beam);
      l.beam.setVector3('eye', eye);
    });
    return started;
  }
}
