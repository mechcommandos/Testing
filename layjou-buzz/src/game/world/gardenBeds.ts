import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Garden, GardenRules } from '../interaction/gardens';
import type { WorldMaterials } from './materials';

const MAX_CROPS = 12;

const VERTEX = `
precision highp float;
attribute vec3 position, normal;
attribute vec2 uv, uv2;
uniform mat4 worldViewProjection;
uniform vec3 leafColors[${MAX_CROPS}], topColors[${MAX_CROPS}];
varying vec2 vLocal;
varying float vR;
varying vec3 vLeaf, vTop, vNormal;
void main(){
  int i = int(uv2.x + 0.5);
  vLeaf = leafColors[i];
  vTop = topColors[i];
  vLocal = uv;
  vR = uv2.y;
  vNormal = normal;
  gl_Position = worldViewProjection * vec4(position, 1.0);
}`;

const FRAGMENT = `
precision highp float;
varying vec2 vLocal;
varying float vR;
varying vec3 vLeaf, vTop, vNormal;
uniform vec3 sunDir, nightTint;
uniform float daylight, weatherLight;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  float r = length(vLocal) / vR;
  // A light veil over the island ground (which shows through and keeps its own color and style):
  // soft edges, faint furrows and a few small sprouts hint at the plot.
  float edge = (hash(floor(vLocal * 3.0)) - 0.5) * 0.1;
  float fade = 1.0 - smoothstep(0.55 + edge, 1.0, r);
  if (fade < 0.01) discard;
  float row = vLocal.y / 0.55;
  float furrow = 0.5 + 0.5 * cos(row * 6.2831853);
  vec3 c = vec3(0.30, 0.22, 0.14);
  float a = fade * (0.05 + 0.07 * furrow);
  // Small sprouts on the ridges, in the crop's leaf color, with a tiny touch of its color at the heart.
  vec2 cell = vec2(floor(vLocal.x / 0.6), floor(row + 0.5));
  vec2 center = vec2((cell.x + 0.5) * 0.6 + (hash(cell) - 0.5) * 0.2, cell.y * 0.55);
  vec2 d = vLocal - center;
  float on = step(0.35, hash(cell + 3.1)) * (1.0 - smoothstep(0.5, 0.7, r));
  float ang = atan(d.y, d.x) + hash(cell) * 6.2831853;
  float rr = length(d);
  float lobe = 0.065 + 0.03 * cos(ang * 3.0);
  float leaf = (1.0 - smoothstep(lobe - 0.012, lobe, rr)) * on;
  float top = (1.0 - smoothstep(0.018, 0.028, rr)) * on;
  c = mix(c, vLeaf, leaf);
  a = mix(a, 0.55 * fade, leaf);
  c = mix(c, vTop, top * 0.6);
  float light = clamp(dot(normalize(vNormal), normalize(sunDir)) * 0.5 + 0.6, 0.45, 1.0);
  c *= light * mix(nightTint, vec3(1.0), daylight) * weatherLight;
  gl_FragColor = vec4(c, a);
}`;

/**
 * Vegetable plots as a light veil over the ground (one draw call for every plot of the island):
 * the island texture shows through, with faint furrows and small sprouts of the crop.
 */
export function createGardenBeds(scene: Scene, materials: WorldMaterials, gardens: readonly Garden[], rules: GardenRules, heightAt: (x: number, z: number) => number): Mesh | null {
  if (!gardens.length) return null;
  const crops = Object.keys(rules.crops).slice(0, MAX_CROPS);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const uv2s: number[] = [];
  const indices: number[] = [];
  const rings = 8;
  const segments = 24;
  const lift = 0.05;
  for (const g of gardens) {
    const crop = Math.max(0, crops.indexOf(g.crop));
    const cos = Math.cos(g.rot);
    const sin = Math.sin(g.rot);
    const base = positions.length / 3;
    const vertex = (lx: number, lz: number) => {
      const x = g.x + lx * cos - lz * sin;
      const z = g.z + lx * sin + lz * cos;
      positions.push(x, heightAt(x, z) + lift, z);
      const e = 0.3;
      const nx = heightAt(x - e, z) - heightAt(x + e, z);
      const nz = heightAt(x, z - e) - heightAt(x, z + e);
      const len = Math.hypot(nx, 2 * e, nz);
      normals.push(nx / len, (2 * e) / len, nz / len);
      uvs.push(lx, lz);
      uv2s.push(crop, g.radius);
    };
    vertex(0, 0);
    for (let r = 1; r <= rings; r++)
      for (let s = 0; s < segments; s++) {
        const a = (s / segments) * Math.PI * 2;
        const rad = (r / rings) * g.radius;
        vertex(Math.cos(a) * rad, Math.sin(a) * rad);
      }
    const at = (r: number, s: number) => base + (r === 0 ? 0 : 1 + (r - 1) * segments + (s % segments));
    for (let s = 0; s < segments; s++) indices.push(at(0, 0), at(1, s), at(1, s + 1));
    for (let r = 1; r < rings; r++)
      for (let s = 0; s < segments; s++) indices.push(at(r, s), at(r + 1, s + 1), at(r, s + 1), at(r, s), at(r + 1, s), at(r + 1, s + 1));
  }
  const mesh = new Mesh('garden-beds', scene);
  const vd = new VertexData();
  vd.positions = positions;
  vd.normals = normals;
  vd.uvs = uvs;
  vd.uvs2 = uv2s;
  vd.indices = indices;
  vd.applyToMesh(mesh);
  mesh.isPickable = false;

  const material = new ShaderMaterial('garden-beds', scene, { vertexSource: VERTEX, fragmentSource: FRAGMENT }, {
    attributes: ['position', 'normal', 'uv', 'uv2'],
    uniforms: ['worldViewProjection', 'leafColors', 'topColors', 'sunDir', 'nightTint', 'daylight', 'weatherLight'],
    needAlphaBlending: true,
  });
  const pad = (key: 'leaf' | 'top') => {
    const list = crops.map((c) => Color3.FromHexString(rules.crops[c]![key]));
    while (list.length < MAX_CROPS) list.push(Color3.White());
    return list;
  };
  material.setColor3Array('leafColors', pad('leaf'));
  material.setColor3Array('topColors', pad('top'));
  material.setColor3('nightTint', Color3.White());
  material.setFloat('daylight', 1);
  material.setFloat('weatherLight', 1);
  material.backFaceCulling = false;
  material.zOffset = -2;
  mesh.material = materials.register(material);
  mesh.freezeWorldMatrix();
  return mesh;
}
