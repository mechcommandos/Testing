import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { rng } from './weather';
import { LAMP_GLSL, LAMP_UNIFORMS } from '../../shaders/lamps';
import { SOFT_GLSL, SOFT_UNIFORMS } from '../../shaders/soft';
import { UNDERWATER_FLORA, type FloraId } from './floraIds';

/**
 * Procedural plants for what the pipeline does not ship yet: kelp, sea grass, three corals and
 * alpine tufts. Each one is a small vertex-colored mesh (alpha = how much the vertex sways),
 * drawn with thin instances like the other vegetation: one draw call per plant kind.
 */

const vertex = `
precision highp float;
attribute vec3 position, normal;
attribute vec4 color;
#include<instancesDeclaration>
uniform mat4 viewProjection;
uniform float time, wind, swayAmp, windScale, hueSwap;
varying vec3 vNormal, vColor, vWorld;
void main(){
#include<instancesVertex>
  vec3 p = position;
  float ph = finalWorld[3].x * 0.7 + finalWorld[3].z * 1.3;
  float k = swayAmp * mix(1.0, wind, windScale) * color.a;
  p.x += sin(time * 1.3 + ph + p.y * 1.7) * k;
  p.z += cos(time * 1.1 + ph * 1.3 + p.y * 1.3) * k * 0.7;
  vec4 wp = finalWorld * vec4(p, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(finalWorld) * normal);
  // Each plant gets its own shade so a meadow or a reef never looks copy-pasted.
  float h = fract(sin(dot(finalWorld[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
  vColor = color.rgb * (0.86 + 0.28 * h);
  // Reefs: half of the warm-colored plants swap their green and blue (orange -> pink, gold -> magenta).
  float swap = hueSwap * step(color.g, color.r) * step(0.5, fract(h * 7.31));
  vColor = mix(vColor, vColor.rbg, swap);
  gl_Position = viewProjection * wp;
}`;

const fragment = `
precision highp float;
varying vec3 vNormal, vColor, vWorld;
uniform sampler2D ramp;
uniform vec3 sunDir, nightTint, eye, underwaterColor;
uniform float daylight, weatherLight, underwater, toneAmount, seasonAmount;
uniform vec3 seasonTint, horizonColor;
${LAMP_GLSL}${SOFT_GLSL}
void main(){
  vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  float l = clamp(dot(n, normalize(sunDir)) * 0.5 + 0.5, 0.0, 0.999);
  vec3 tone = softTone(ramp, l);
  vec3 lit = mix(nightTint, vec3(1.0), daylight) * weatherLight;
  // Seasons: only green parts (leaves, grass) turn; flowers keep their colour.
  float green = clamp((vColor.g - max(vColor.r, vColor.b)) * 5.0, 0.0, 1.0);
  vec3 base = mix(vColor, seasonTint, seasonAmount * green);
  lit = withLamps(lit, vWorld);
  vec3 d = eye - vWorld;
  vec3 c = softShade(base * mix(vec3(1.0), tone, toneAmount), n, d, 1.0) * lit;
  // Land plants fade into the horizon like the ground; under water, into turquoise.
  c = mix(softGrade(softHaze(c, horizonColor * lit, d)), c, underwater);
  float k = underwater * (1.0 - exp(-length(d) * 0.045));
  gl_FragColor = vec4(mix(c, underwaterColor * lit, k), 1.0);
}`;

/** `underwaterPlants`: constant sway from the current; otherwise the sway follows the wind. */
export function createFloraMaterial(scene: Scene, ramp: Texture, underwaterPlants: boolean, swayAmp: number): ShaderMaterial {
  const m = new ShaderMaterial(underwaterPlants ? 'flora-sea' : 'flora-land', scene, { vertexSource: vertex, fragmentSource: fragment }, {
    attributes: ['position', 'normal', 'color'],
    uniforms: ['world', 'viewProjection', 'time', 'wind', 'swayAmp', 'windScale', 'sunDir', 'nightTint', 'daylight', 'weatherLight', 'eye', 'underwater', 'underwaterColor', 'hueSwap', 'toneAmount', 'seasonTint', 'seasonAmount', 'horizonColor', ...LAMP_UNIFORMS, ...SOFT_UNIFORMS],
    samplers: ['ramp'],
  });
  m.backFaceCulling = false;
  m.setTexture('ramp', ramp);
  m.setFloat('swayAmp', swayAmp);
  m.setFloat('windScale', underwaterPlants ? 0 : 1);
  m.setFloat('hueSwap', underwaterPlants ? 1 : 0);
  m.setColor3('seasonTint', Color3.White());
  m.setFloat('seasonAmount', 0);
  // Under water the toon ramp is softer, so the reef keeps its bright colors.
  m.setFloat('toneAmount', underwaterPlants ? 0.18 : 0.4);
  m.setFloat('wind', 1);
  m.setFloat('time', 0);
  m.setVector3('sunDir', new Vector3(-0.4, 0.85, 0.35));
  m.setColor3('nightTint', Color3.White());
  m.setFloat('daylight', 1);
  m.setFloat('weatherLight', 1);
  m.setVector3('eye', Vector3.Zero());
  m.setFloat('underwater', 0);
  m.setColor3('underwaterColor', Color3.FromHexString('#2fb6c0'));
  return m;
}

class Geo {
  readonly positions: number[] = [];
  readonly normals: number[] = [];
  readonly colors: number[] = [];
  readonly indices: number[] = [];
  vertex(p: Vector3, n: Vector3, c: Color3, sway: number): number {
    this.positions.push(p.x, p.y, p.z);
    this.normals.push(n.x, n.y, n.z);
    this.colors.push(c.r, c.g, c.b, sway);
    return this.positions.length / 3 - 1;
  }
  tri(a: number, b: number, c: number): void {
    this.indices.push(a, b, c);
  }
  mesh(name: string, scene: Scene): Mesh {
    const vd = new VertexData();
    vd.positions = this.positions;
    vd.indices = this.indices;
    vd.normals = this.normals;
    vd.colors = this.colors;
    const m = new Mesh(name, scene);
    vd.applyToMesh(m);
    return m;
  }
}

const hex = (h: string) => Color3.FromHexString(h);

/**
 * A tapered, curved blade (grass, kelp ribbon). `wave` makes it ripple along its length.
 * Sway grows from 0 at the root to 1 at the tip.
 */
function blade(g: Geo, base: Vector3, height: number, width: number, yaw: number, lean: number, wave: number, root: Color3, tip: Color3, segments: number, random: () => number): void {
  const side = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const fwd = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const phase = random() * 6.28;
  let prevL = -1;
  let prevR = -1;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const w = width * (1 - t * 0.85) * (0.5 + 0.5 * Math.sin(Math.min(1, t * 4) * Math.PI * 0.5));
    const off = fwd.scale(lean * t * t * height).add(side.scale(Math.sin(t * 9 + phase) * wave * t));
    const c = new Vector3(base.x + off.x, base.y + t * height, base.z + off.z);
    const col = Color3.Lerp(root, tip, t);
    const n = fwd.scale(-1);
    const l = g.vertex(c.subtract(side.scale(w / 2)), n, col, Math.pow(t, 1.4));
    const r = g.vertex(c.add(side.scale(w / 2)), n, col, Math.pow(t, 1.4));
    if (prevL >= 0) {
      g.tri(prevL, l, r);
      g.tri(prevL, r, prevR);
    }
    prevL = l;
    prevR = r;
  }
}

/** A tapered prism between two points (coral branches). */
function limb(g: Geo, a: Vector3, b: Vector3, r0: Vector3 | number, r1: number, c0: Color3, c1: Color3, sides = 5): void {
  const radius0 = typeof r0 === 'number' ? r0 : r0.x;
  const axis = b.subtract(a).normalize();
  const ref = Math.abs(axis.y) < 0.9 ? Vector3.Up() : Vector3.Right();
  const u = Vector3.Cross(axis, ref).normalize();
  const v = Vector3.Cross(axis, u).normalize();
  const ring = (p: Vector3, r: number, c: Color3) =>
    Array.from({ length: sides }, (_, i) => {
      const ang = (i / sides) * Math.PI * 2;
      const n = u.scale(Math.cos(ang)).add(v.scale(Math.sin(ang)));
      return g.vertex(p.add(n.scale(r)), n, c, 0);
    });
  const A = ring(a, radius0, c0);
  const B = ring(b, r1, c1);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    g.tri(A[i]!, B[i]!, B[j]!);
    g.tri(A[i]!, B[j]!, A[j]!);
  }
  // Rounded tip cap.
  const tip = g.vertex(b.add(axis.scale(r1)), axis, c1, 0);
  for (let i = 0; i < sides; i++) g.tri(B[i]!, tip, B[(i + 1) % sides]!);
}

function kelp(g: Geo, random: () => number): void {
  const n = 3 + Math.floor(random() * 3);
  for (let i = 0; i < n; i++) {
    const a = random() * 6.28;
    blade(g, new Vector3(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12), 1.5 + random() * 1.3, 0.16 + random() * 0.08, random() * 6.28, 0.15, 0.12, hex('#3f6b2e'), hex('#a9c94a'), 10, random);
  }
  // Little floats along the stipes.
  for (let i = 0; i < 4; i++) limb(g, new Vector3((random() - 0.5) * 0.3, 0.6 + i * 0.35, (random() - 0.5) * 0.3), new Vector3((random() - 0.5) * 0.3, 0.66 + i * 0.35, (random() - 0.5) * 0.3), 0.035, 0.035, hex('#c9b24a'), hex('#d9c45a'), 4);
}

function seagrass(g: Geo, random: () => number): void {
  for (let i = 0; i < 11; i++) {
    const a = random() * 6.28;
    const r = random() * 0.22;
    blade(g, new Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), 0.3 + random() * 0.35, 0.05, random() * 6.28, 0.25, 0.03, hex('#2f8a5a'), hex('#8fd6a0'), 4, random);
  }
}

function coralBranch(g: Geo, random: () => number): void {
  const pink = random() < 0.5;
  const base = pink ? hex('#ff4f86') : hex('#ff7a2e');
  const tip = pink ? hex('#ffd6e2') : hex('#ffe0a8');
  const grow = (from: Vector3, dir: Vector3, len: number, r: number, depth: number) => {
    const to = from.add(dir.scale(len));
    limb(g, from, to, r, r * 0.72, Color3.Lerp(base, tip, (3 - depth) / 4), Color3.Lerp(base, tip, (4 - depth) / 4));
    if (depth <= 0) return;
    const kids = 2 + (random() < 0.4 ? 1 : 0);
    for (let k = 0; k < kids; k++) {
      const a = random() * 6.28;
      const d = new Vector3(dir.x + Math.cos(a) * 0.7, dir.y + 0.4, dir.z + Math.sin(a) * 0.7).normalize();
      grow(to, d, len * (0.65 + random() * 0.2), r * 0.72, depth - 1);
    }
  };
  grow(Vector3.Zero(), Vector3.Up(), 0.28, 0.07, 3);
}

function coralFan(g: Geo, random: () => number): void {
  const c0 = hex('#9b5cf0');
  const c1 = hex('#f0c8ff');
  const spokes = 9;
  const yaw = random() * 6.28;
  const side = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const n = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const centre = g.vertex(Vector3.Zero(), n, c0, 0);
  const rim: number[] = [];
  for (let i = 0; i <= spokes; i++) {
    const a = Math.PI * (0.12 + 0.76 * (i / spokes));
    const r = 0.75 + random() * 0.25;
    const p = side.scale(Math.cos(a) * r).add(new Vector3(0, Math.sin(a) * r, 0));
    rim.push(g.vertex(p, n, c1, 0.35));
    // Ridges: thin ribs drawn as limbs give the lacy look.
    limb(g, Vector3.Zero(), p.scale(0.98), 0.018, 0.01, c0, c1, 3);
  }
  for (let i = 0; i < spokes; i++) g.tri(centre, rim[i]!, rim[i + 1]!);
}

function coralBrain(g: Geo, random: () => number): void {
  const a = hex('#ffd84a');
  const b = hex('#e08a2a');
  const lat = 7;
  const lon = 12;
  const rows: number[][] = [];
  const twist = random() * 6.28;
  for (let i = 0; i <= lat; i++) {
    const th = (i / lat) * Math.PI * 0.5;
    const row: number[] = [];
    for (let j = 0; j < lon; j++) {
      const ph = (j / lon) * Math.PI * 2;
      const n = new Vector3(Math.cos(ph) * Math.cos(th), Math.sin(th), Math.sin(ph) * Math.cos(th));
      // Meandering grooves.
      const groove = 0.5 + 0.5 * Math.sin(ph * 5 + th * 7 + twist);
      const r = 0.38 * (0.92 + groove * 0.12);
      row.push(g.vertex(n.scale(r).multiplyByFloats(1, 0.75, 1), n, Color3.Lerp(b, a, groove), 0));
    }
    rows.push(row);
  }
  for (let i = 0; i < lat; i++)
    for (let j = 0; j < lon; j++) {
      const k = (j + 1) % lon;
      g.tri(rows[i]![j]!, rows[i + 1]![j]!, rows[i + 1]![k]!);
      g.tri(rows[i]![j]!, rows[i + 1]![k]!, rows[i]![k]!);
    }
}

function alpineGrass(g: Geo, random: () => number): void {
  for (let i = 0; i < 14; i++) {
    const a = random() * 6.28;
    const r = random() * 0.2;
    const dry = random() < 0.3;
    blade(g, new Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), 0.25 + random() * 0.3, 0.045, random() * 6.28, 0.5, 0.02, hex('#5f8f5a'), dry ? hex('#d9c27a') : hex('#a6cf8e'), 4, random);
  }
}

function alpineFlowers(g: Geo, random: () => number): void {
  alpineGrass(g, random);
  const heads = [hex('#fff8eb'), hex('#5a7be0'), hex('#fff8eb'), hex('#c58be8')];
  for (let i = 0; i < 4; i++) {
    const a = random() * 6.28;
    const r = 0.08 + random() * 0.15;
    const h = 0.28 + random() * 0.2;
    const top = new Vector3(Math.cos(a) * r, h, Math.sin(a) * r);
    limb(g, new Vector3(top.x * 0.5, 0, top.z * 0.5), top, 0.012, 0.01, hex('#5f8f5a'), hex('#7fae6a'), 3);
    const col = heads[i % heads.length]!;
    const up = Vector3.Up();
    const centre = g.vertex(top.add(new Vector3(0, 0.01, 0)), up, hex('#f2c14e'), 0.8);
    const petals = 5;
    const ring: number[] = [];
    for (let p = 0; p < petals * 2; p++) {
      const ang = (p / (petals * 2)) * Math.PI * 2;
      const rr = p % 2 ? 0.035 : 0.085;
      ring.push(g.vertex(top.add(new Vector3(Math.cos(ang) * rr, 0, Math.sin(ang) * rr)), up, col, 0.8));
    }
    for (let p = 0; p < ring.length; p++) g.tri(centre, ring[p]!, ring[(p + 1) % ring.length]!);
  }
}

const BUILDERS: Record<FloraId, (g: Geo, random: () => number) => void> = {
  'proc.kelp': kelp,
  'proc.seagrass': seagrass,
  'proc.coral-branch': coralBranch,
  'proc.coral-fan': coralFan,
  'proc.coral-brain': coralBrain,
  'proc.alpine-grass': alpineGrass,
  'proc.alpine-flowers': alpineFlowers,
};

/** Builds the source mesh of a procedural plant (deterministic for a given id). */
export function buildFlora(id: FloraId, scene: Scene): Mesh {
  const g = new Geo();
  let seed = 0;
  for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
  BUILDERS[id](g, rng(Math.abs(seed)));
  return g.mesh(`flora-${id}`, scene);
}

export const isUnderwaterFlora = (id: string) => UNDERWATER_FLORA.has(id);
