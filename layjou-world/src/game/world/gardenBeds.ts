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
  // Soft, slightly irregular edge: the plot blends into the island ground.
  float edge = (hash(floor(vLocal * 3.0)) - 0.5) * 0.08;
  float alpha = 1.0 - smoothstep(0.86 + edge, 1.0, r);
  if (alpha < 0.01) discard;
  // Furrows every 0.5 m (ridges lighter), crumbly soil.
  float row = vLocal.y / 0.5;
  float ridge = 0.5 + 0.5 * cos(row * 6.2831853);
  vec3 c = mix(vec3(0.34, 0.22, 0.15), vec3(0.56, 0.40, 0.27), ridge);
  c *= 0.9 + 0.2 * hash(floor(vLocal * 14.0));
  // One plant every 0.42 m on each ridge: a star of leaves around the colored top of the crop.
  vec2 cell = vec2(floor(vLocal.x / 0.42), floor(row + 0.5));
  vec2 center = vec2((cell.x + 0.5) * 0.42 + (hash(cell) - 0.5) * 0.12, cell.y * 0.5);
  vec2 d = vLocal - center;
  float on = step(0.12, hash(cell + 3.1)) * (1.0 - smoothstep(0.62, 0.78, r));
  float ang = atan(d.y, d.x) + hash(cell) * 6.2831853;
  float rr = length(d);
  float lobe = 0.12 + 0.06 * cos(ang * 3.0);
  float leaf = (1.0 - smoothstep(lobe - 0.015, lobe, rr)) * on;
  float top = (1.0 - smoothstep(0.038, 0.052, rr)) * on;
  c = mix(c, vLeaf * (0.8 + 0.4 * (1.0 - rr / 0.18)), leaf);
  c = mix(c, vTop, top);
  // Darker rim of freshly turned soil.
  c *= mix(1.0, 0.82, smoothstep(0.8, 0.92, r));
  float light = clamp(dot(normalize(vNormal), normalize(sunDir)) * 0.5 + 0.6, 0.45, 1.0);
  c *= light * mix(nightTint, vec3(1.0), daylight) * weatherLight;
  gl_FragColor = vec4(c, alpha);
}`;

/**
 * Tilled vegetable plots drawn on the ground (one draw call for every plot of the island):
 * furrows, soft edges, and the leaves and colored tops of the crop that grows there.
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
