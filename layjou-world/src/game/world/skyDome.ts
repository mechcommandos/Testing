import type { Scene } from '@babylonjs/core/scene';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';

/** Sky look, from engine.json > sky (colors are hex strings). */
export interface SkyRules {
  dayZenith: string;
  dayHorizon: string;
  sunsetHorizon: string;
  sunsetGlow: string;
  nightZenith: string;
  nightHorizon: string;
  /** Grey the sky turns to under a full cloud cover (rain). */
  overcast: string;
  sun: string;
  moon: string;
  /** Angular radius (radians) of the sun disk and of the moon. */
  sunSize: number;
  moonSize: number;
  /** Where the dark part of the moon sits (fraction of its radius): the crescent is what is left. */
  crescentOffset: [number, number];
  /** Cloud cover added to the weather cover (0..1), noise scale and drift speed. */
  cloudBase: number;
  cloudScale: number;
  cloudSpeed: number;
  /** Share of sky cells holding a star (0..1). */
  starDensity: number;
}

type Rgb = [number, number, number];

export const hexRgb = (hex: string): Rgb => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * The two key colors of the sky for a moment of the day: zenith and horizon. Pure (unit-tested);
 * the horizon color is shared with the sea edge and the far-island haze so they melt together.
 *  - daylight: 0 night .. 1 day (clock);
 *  - sunY: sun height (−1..1), a low sun warms the horizon (dawn, dusk);
 *  - clouds: weather cover 0..1, greys everything.
 */
export function skyColors(r: SkyRules, daylight: number, sunY: number, clouds: number): { zenith: Rgb; horizon: Rgb; glow: number } {
  const glow = clamp01(1 - Math.abs(sunY) / 0.45) * clamp01(daylight * 1.6 + 0.15);
  const dayHorizon = mix(hexRgb(r.dayHorizon), hexRgb(r.sunsetHorizon), glow);
  let zenith = mix(hexRgb(r.nightZenith), hexRgb(r.dayZenith), daylight);
  let horizon = mix(hexRgb(r.nightHorizon), dayHorizon, daylight);
  const grey = clamp01((clouds - 0.4) / 0.6) * 0.75;
  const overcast = mix(hexRgb(r.overcast), hexRgb(r.nightZenith), 1 - daylight);
  zenith = mix(zenith, overcast, grey);
  horizon = mix(horizon, overcast, grey * 0.8);
  return { zenith, horizon, glow };
}

const VERTEX = `
precision highp float;
attribute vec3 position;
uniform mat4 worldViewProjection;
varying vec3 vDir;
void main(){
  vDir = position;
  gl_Position = worldViewProjection * vec4(position, 1.0);
}`;

const FRAGMENT = `
precision highp float;
varying vec3 vDir;
uniform vec3 sunDir, moonDir, zenith, horizon, sunsetGlow, sunColor, moonColor;
uniform float time, daylight, glow, cover, cloudScale, cloudSpeed, starDensity, sunSize, moonSize;
uniform vec2 crescent;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hash3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(17.0, 9.0); a *= 0.5; }
  return v;
}

void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  float night = 1.0 - daylight;
  vec3 s = normalize(sunDir);

  // Gradient: deep at the zenith, luminous at the horizon; below it, the horizon color (seamless sea edge).
  vec3 c = mix(horizon, zenith, pow(clamp(h, 0.0, 1.0), 0.5));

  // Dawn / dusk: a warm band along the horizon, stronger on the sun's side.
  float toSun = max(dot(d, s), 0.0);
  float band = 1.0 - smoothstep(0.0, 0.35, abs(h));
  c = mix(c, sunsetGlow, glow * band * (0.25 + 0.6 * pow(toSun, 3.0)));

  // Stars: one per lucky cell of a direction grid, twinkling; only at night and above the horizon.
  if (night > 0.01 && h > 0.0) {
    vec3 q = d * 180.0;
    vec3 cell = floor(q);
    float r = hash3(cell);
    if (r > 1.0 - starDensity) {
      vec3 center = cell + 0.5 + 0.35 * (vec3(hash3(cell + 1.3), hash3(cell + 2.7), hash3(cell + 4.1)) - 0.5);
      float star = smoothstep(0.32, 0.0, length(q - center));
      float twinkle = 0.65 + 0.35 * sin(time * (1.5 + 3.0 * r) + r * 80.0);
      c += vec3(0.95, 0.97, 1.0) * star * twinkle * 1.4 * night * smoothstep(0.0, 0.25, h) * (1.0 - cover);
    }
  }

  // Crescent moon (direction from moonDirection(): opposite the sun, well above the horizon at night).
  vec3 m = normalize(moonDir);
  vec3 mx = normalize(cross(vec3(0.0, 1.0, 0.0), m));
  vec3 my = cross(m, mx);
  float facing = dot(d, m);
  vec2 uv = vec2(dot(d, mx), dot(d, my)) / moonSize;
  float disk = smoothstep(1.0, 0.86, length(uv));
  float shade = smoothstep(1.0, 0.86, length(uv - crescent));
  float moon = disk * (1.0 - shade) * step(0.0, facing);
  float halo = (pow(max(facing, 0.0), 900.0) * 0.35 + pow(max(facing, 0.0), 60.0) * 0.10) * (1.0 - disk * shade);
  c = mix(c, moonColor, moon * night);
  c += moonColor * halo * night;

  // Sun: soft disk, bright core and a wide halo.
  float sunDisk = smoothstep(cos(sunSize), cos(sunSize * 0.7), toSun);
  float sunHalo = pow(toSun, 12.0) * 0.35 + pow(toSun, 220.0) * 0.6;
  c = mix(c, sunColor, sunDisk * daylight);
  c += mix(sunColor, sunsetGlow, glow) * sunHalo * daylight;

  // Clouds: a fbm layer projected on a dome, drifting; puffy (lit side towards the sun or moon).
  if (h > 0.0) {
    vec2 p = d.xz / (h + 0.18) * cloudScale + vec2(time * cloudSpeed, time * cloudSpeed * 0.35);
    float n = fbm(p);
    float threshold = mix(0.66, 0.36, cover);
    float a = smoothstep(threshold, threshold + 0.2, n) * smoothstep(0.0, 0.22, h);
    vec3 light = normalize(mix(m, s, daylight));
    float lit = clamp(0.55 + (n - fbm(p + light.xz * 0.25)) * 4.0, 0.0, 1.0);
    vec3 dayLit = mix(vec3(1.0), sunsetGlow, glow * 0.65);
    vec3 dayShade = mix(vec3(0.74, 0.80, 0.90), sunsetGlow * 0.7 + 0.15, glow * 0.4);
    vec3 nightLit = moonColor * 0.32 + zenith * 0.4;
    vec3 nightShade = zenith * 0.9;
    vec3 cl = mix(mix(nightShade, nightLit, lit), mix(dayShade, dayLit, lit), daylight);
    cl = mix(cl, horizon * 0.9, cover * 0.45);
    // Silver lining around the sun.
    cl += sunColor * pow(toSun, 30.0) * (1.0 - a) * 0.6 * daylight;
    c = mix(c, cl, a * 0.95);
  }

  gl_FragColor = vec4(c, 1.0);
}`;

/**
 * Where the moon hangs: opposite the sun's azimuth, at a fixed height (about 11°, inside the follow camera view) so a
 * player looking around at night finds it easily.
 */
export function moonDirection(sunDir: { x: number; z: number }): { x: number; y: number; z: number } {
  const len = Math.hypot(sunDir.x, sunDir.z) || 1;
  const elev = 0.2;
  const x = (-sunDir.x / len) * Math.cos(elev);
  const z = (-sunDir.z / len) * Math.cos(elev);
  return { x, y: Math.sin(elev), z };
}

/** Painted sky dome: gradient, sun, crescent moon, stars and drifting clouds. One draw call. */
export class SkyDome {
  readonly mesh: Mesh;
  private readonly material: ShaderMaterial;
  private readonly sun = new Vector3(0, 1, 0);
  readonly moon = new Vector3(0, 1, 0);
  /** Current horizon color (sea edge, haze and clear color follow it). */
  readonly horizon = new Color3();

  constructor(
    scene: Scene,
    private readonly rules: SkyRules,
    radius: number,
  ) {
    this.mesh = CreateSphere('sky', { diameter: radius * 2, segments: 32, sideOrientation: Mesh.BACKSIDE }, scene);
    this.mesh.infiniteDistance = true;
    this.mesh.isPickable = false;
    this.mesh.applyFog = false;
    this.material = new ShaderMaterial('sky-dome', scene, { vertexSource: VERTEX, fragmentSource: FRAGMENT }, {
      attributes: ['position'],
      uniforms: ['worldViewProjection', 'sunDir', 'moonDir', 'zenith', 'horizon', 'sunsetGlow', 'sunColor', 'moonColor', 'time', 'daylight', 'glow', 'cover', 'cloudScale', 'cloudSpeed', 'starDensity', 'sunSize', 'moonSize', 'crescent'],
    });
    // Writes depth at its radius like the pipeline dome did: anything farther away stays hidden.
    const c3 = (hex: string) => Color3.FromHexString(hex);
    this.material.setColor3('sunsetGlow', c3(rules.sunsetGlow));
    this.material.setColor3('sunColor', c3(rules.sun));
    this.material.setColor3('moonColor', c3(rules.moon));
    this.material.setFloat('cloudScale', rules.cloudScale);
    this.material.setFloat('cloudSpeed', rules.cloudSpeed);
    this.material.setFloat('starDensity', rules.starDensity);
    this.material.setFloat('sunSize', rules.sunSize);
    this.material.setFloat('moonSize', rules.moonSize);
    this.material.setVector2('crescent', { x: rules.crescentOffset[0], y: rules.crescentOffset[1] } as never);
    this.mesh.material = this.material;
    this.update(0, 1, { x: 0, y: 1, z: 0 }, 0);
  }

  update(time: number, daylight: number, sunDir: { x: number; y: number; z: number }, clouds: number): void {
    // The clock keeps the light vector above the horizon at night (for shading); the sky wants the
    // real sun: below the horizon at night, so it is hidden and the moon rises opposite.
    const sunY = daylight > 0.02 ? sunDir.y * Math.min(1, daylight * 2) : -0.4;
    this.sun.set(sunDir.x, sunY, sunDir.z).normalize();
    const { zenith, horizon, glow } = skyColors(this.rules, daylight, this.sun.y, clouds);
    this.horizon.set(horizon[0], horizon[1], horizon[2]);
    const m = this.material;
    m.setFloat('time', time);
    m.setFloat('daylight', daylight);
    m.setFloat('glow', glow);
    m.setFloat('cover', Math.min(1, clouds + this.rules.cloudBase));
    m.setVector3('sunDir', this.sun);
    const md = moonDirection(sunDir);
    this.moon.set(md.x, md.y, md.z);
    m.setVector3('moonDir', this.moon);
    m.setColor3('zenith', new Color3(zenith[0], zenith[1], zenith[2]));
    m.setColor3('horizon', this.horizon);
  }
}
