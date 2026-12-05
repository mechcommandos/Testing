import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateTube } from '@babylonjs/core/Meshes/Builders/tubeBuilder';
import { CreateDisc } from '@babylonjs/core/Meshes/Builders/discBuilder';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Axis } from './archipelago';
import type { BoxCollider } from '../player/controller';
import { rng } from './weather';
// Thin instances (the planets' ground cover, D30) use Babylon's instancing includes.
import '@babylonjs/core/Shaders/ShadersInclude/instancesDeclaration';
import '@babylonjs/core/Shaders/ShadersInclude/instancesVertex';

/** Toon shading with per-vertex colors (procedural props); same lighting uniforms as the pipeline shaders. */
const vertex = `
precision highp float;
attribute vec3 position, normal;
attribute vec4 color;
uniform mat4 viewProjection;
#include<instancesDeclaration>
varying vec3 vNormal, vColor;
void main(){
#include<instancesVertex>
  vNormal = normalize(mat3(finalWorld) * normal);
  vColor = color.rgb;
  gl_Position = viewProjection * finalWorld * vec4(position, 1.0);
}`;
const fragment = `
precision highp float;
varying vec3 vNormal, vColor;
uniform sampler2D ramp;
uniform vec3 sunDir, nightTint;
uniform float daylight, weatherLight;
void main(){
  float l = clamp(dot(normalize(vNormal), normalize(sunDir)) * 0.5 + 0.5, 0.0, 0.999);
  // Soft bands (D30): each shade band melts into the next over its last third.
  float band = floor(l * 4.0);
  vec3 tone = mix(texture2D(ramp, vec2((band + 0.5) / 4.0, 0.5)).rgb, texture2D(ramp, vec2((min(band + 1.0, 3.0) + 0.5) / 4.0, 0.5)).rgb, smoothstep(0.6, 1.0, fract(l * 4.0)));
  vec3 c = vColor * mix(vec3(1.0), tone, 0.45) * (0.94 + 0.06 * normalize(vNormal).y);
  gl_FragColor = vec4(c * mix(nightTint, vec3(1.0), daylight) * weatherLight, 1.0);
}`;

export function createVertexToon(scene: Scene, ramp: Texture): ShaderMaterial {
  const m = new ShaderMaterial('vertex-toon', scene, { vertexSource: vertex, fragmentSource: fragment }, {
    attributes: ['position', 'normal', 'color'],
    uniforms: ['world', 'viewProjection', 'sunDir', 'nightTint', 'daylight', 'weatherLight', 'time', 'wind'],
    samplers: ['ramp'],
  });
  m.setTexture('ramp', ramp);
  m.setVector3('sunDir', new Vector3(-0.4, 0.85, 0.35));
  m.setColor3('nightTint', Color3.White());
  m.setFloat('daylight', 1);
  m.setFloat('weatherLight', 1);
  return m;
}

export interface BridgeSpec {
  axis: Axis;
  lateral: number;
  start: number;
  end: number;
  width: number;
  /** Deck height (top of the planks) at t in [0, 1] from start to end. */
  deckAt(t: number): number;
  /** Seabed / ground under the bridge, for the piles. */
  groundAt(x: number, z: number): number;
  colors: { planks: string[]; posts: string; rope: string; flags: string[] };
  seed: number;
}

function paint(mesh: Mesh, hex: string, jitter = 0, random = Math.random): Mesh {
  const c = Color3.FromHexString(hex);
  const k = 1 + (random() - 0.5) * jitter;
  const n = mesh.getTotalVertices();
  const colors = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) colors.set([c.r * k, c.g * k, c.b * k, 1], i * 4);
  mesh.setVerticesData(VertexBuffer.ColorKind, colors);
  return mesh;
}

/**
 * A cosy rope bridge built from primitives and merged into ONE mesh (one draw call): jittered
 * planks in three wood tones, piles down to the seabed, sagging rope rails and little bunting
 * flags. Returns the mesh and two rail colliders that keep the player on the deck.
 */
export function buildBridge(scene: Scene, spec: BridgeSpec, material: ShaderMaterial, name: string): { mesh: Mesh; rails: BoxCollider[] } {
  const random = rng(spec.seed);
  const parts: Mesh[] = [];
  const dir = Math.sign(spec.end - spec.start) || 1;
  const length = Math.abs(spec.end - spec.start);
  const at = (t: number, side = 0) => {
    const along = spec.start + dir * length * t;
    const lat = spec.lateral + side;
    return spec.axis === 'z' ? new Vector3(lat, spec.deckAt(t), along) : new Vector3(along, spec.deckAt(t), lat);
  };
  const yawAlong = spec.axis === 'z' ? 0 : Math.PI / 2;
  const half = spec.width / 2;

  // Planks: 0.3 m wide with small gaps, a little jitter in angle, height and tone.
  const pitch = 0.36;
  const count = Math.max(2, Math.floor(length / pitch));
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const p = at(t);
    const plank = CreateBox(`${name}-plank`, { width: spec.width * (0.94 + random() * 0.08), height: 0.07, depth: 0.3 }, scene);
    plank.position.set(p.x, p.y - 0.035 + (random() - 0.5) * 0.015, p.z);
    plank.rotation.set((random() - 0.5) * 0.04, yawAlong + (random() - 0.5) * 0.05, 0);
    // Tilt with the ramp slope.
    const slope = (spec.deckAt(Math.min(1, t + 0.01)) - spec.deckAt(Math.max(0, t - 0.01))) / (length * 0.02 || 1);
    plank.rotation.x += -Math.atan(slope) * dir;
    parts.push(paint(plank, spec.colors.planks[Math.floor(random() * spec.colors.planks.length)]!, 0.12, random));
  }

  // Posts every ~2.4 m on both sides, piles reaching the seabed.
  const posts = Math.max(1, Math.round(length / 2.4));
  const topOf: Array<{ l: Vector3; r: Vector3 }> = [];
  for (let i = 0; i <= posts; i++) {
    const t = i / posts;
    const row = { l: Vector3.Zero(), r: Vector3.Zero() };
    for (const side of [-1, 1] as const) {
      const p = at(t, side * (half + 0.05));
      const bottom = Math.min(p.y - 0.3, spec.groundAt(p.x, p.z) - 0.3);
      const top = p.y + 0.85;
      const post = CreateCylinder(`${name}-post`, { height: top - bottom, diameterTop: 0.13, diameterBottom: 0.17, tessellation: 6 }, scene);
      post.position.set(p.x, (top + bottom) / 2, p.z);
      parts.push(paint(post, spec.colors.posts, 0.1, random));
      const cap = CreateCylinder(`${name}-cap`, { height: 0.06, diameter: 0.2, tessellation: 6 }, scene);
      cap.position.set(p.x, top + 0.03, p.z);
      parts.push(paint(cap, spec.colors.rope));
      if (side < 0) row.l = new Vector3(p.x, top - 0.08, p.z);
      else row.r = new Vector3(p.x, top - 0.08, p.z);
    }
    topOf.push(row);
  }

  // Sagging rope rails between posts, with bunting flags hanging from them.
  for (let i = 0; i < topOf.length - 1; i++) {
    for (const key of ['l', 'r'] as const) {
      const a = topOf[i]![key];
      const b = topOf[i + 1]![key];
      const path: Vector3[] = [];
      for (let k = 0; k <= 8; k++) {
        const u = k / 8;
        const p = Vector3.Lerp(a, b, u);
        p.y -= Math.sin(u * Math.PI) * 0.16;
        path.push(p);
      }
      parts.push(paint(CreateTube(`${name}-rope`, { path, radius: 0.025, tessellation: 5 }, scene), spec.colors.rope));
      for (let f = 1; f <= 3; f++) {
        const u = f / 4;
        const p = Vector3.Lerp(a, b, u);
        p.y -= Math.sin(u * Math.PI) * 0.16 + 0.1;
        const flag = CreateDisc(`${name}-flag`, { radius: 0.11, tessellation: 3, sideOrientation: Mesh.DOUBLESIDE }, scene);
        flag.position.copyFrom(p);
        flag.rotation.set(0, yawAlong + Math.PI / 2, -Math.PI / 2);
        parts.push(paint(flag, spec.colors.flags[(i * 3 + f) % spec.colors.flags.length]!));
      }
    }
  }

  const mesh = Mesh.MergeMeshes(parts, true, true)!;
  mesh.name = name;
  mesh.material = material;
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();

  // Rails: thin boxes along both sides, from the lowest to the highest deck point.
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= 20; i++) {
    lo = Math.min(lo, spec.deckAt(i / 20));
    hi = Math.max(hi, spec.deckAt(i / 20));
  }
  const a = Math.min(spec.start, spec.end) + 0.8;
  const b = Math.max(spec.start, spec.end) - 0.8;
  const rails: BoxCollider[] = [-1, 1].map((side) => {
    const l0 = spec.lateral + side * (half + 0.05) - 0.06;
    const l1 = l0 + 0.12;
    return spec.axis === 'z'
      ? { id: `${name}-rail`, minX: l0, maxX: l1, minZ: a, maxZ: b, minY: lo - 0.2, maxY: hi + 0.9, climbable: false }
      : { id: `${name}-rail`, minX: a, maxX: b, minZ: l0, maxZ: l1, minY: lo - 0.2, maxY: hi + 0.9, climbable: false };
  });
  return { mesh, rails };
}
