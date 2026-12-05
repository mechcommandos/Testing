import type { Scene } from '@babylonjs/core/scene';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { decode } from 'fast-png';
import type { ManifestIndex } from '../core/manifest';
import type { BuzzEngine } from '../data/buzzSchemas';
import type { EngineSettings } from '../data/schemas';
import { createTerrainMaterial, type TerrainLook } from '../game/world/terrain';

/** No shoreline on Buzz ground: the wet band and the foam stay far below. */
const NO_WATER = -1000;

/**
 * Pure: the 4 channel looks of a planet in splat order. When the zone names its channels
 * (`splatChannels`), the looks follow those names; otherwise the engine order is the splat order.
 */
export function groundLooks(ground: BuzzEngine['ground'], planetId: string, splatChannels?: readonly string[]): TerrainLook[] | null {
  const looks = ground.planets[planetId];
  if (!looks) return null;
  if (!splatChannels) return looks.map((l) => ({ ...l }));
  return splatChannels.map((name, i) => ({ ...(looks.find((l) => l.name === name) ?? looks[i]!), name }));
}

/** Decodes the splat PNG in JS: the alpha channel is a 4th weight and must not be premultiplied. */
export function splatTexture(scene: Scene, bytes: ArrayBuffer, name: string): RawTexture {
  const png = decode(new Uint8Array(bytes));
  if (png.channels !== 4 || png.depth !== 8) throw new Error(`${name}: expected an 8-bit RGBA splat map`);
  const pixels = new Uint8Array(png.data.buffer, png.data.byteOffset, png.data.byteLength);
  const texture = RawTexture.CreateRGBATexture(pixels, png.width, png.height, scene, false, false);
  texture.name = name;
  texture.metadata = { edge: edgeWeights(pixels, png.width, png.height), mean: meanWeights(pixels) };
  return texture;
}

/** Pure: the mean weight of each splat channel along the border of the map (RGBA rows), normalised to 1. */
export function edgeWeights(pixels: ArrayLike<number>, width: number, height: number): [number, number, number, number] {
  const sum: [number, number, number, number] = [0, 0, 0, 0];
  const band = Math.max(1, Math.round(Math.min(width, height) * 0.06));
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      if (x >= band && x < width - band && y >= band && y < height - band) continue;
      const i = (y * width + x) * 4;
      for (let c = 0; c < 4; c++) sum[c as 0] += pixels[i + c] ?? 0;
    }
  }
  const total = sum[0] + sum[1] + sum[2] + sum[3] || 1;
  return [sum[0] / total, sum[1] / total, sum[2] / total, sum[3] / total];
}

/** Pure: the mean weight of each splat channel over the whole map (RGBA rows), normalised to 1. */
export function meanWeights(pixels: ArrayLike<number>): [number, number, number, number] {
  const sum: [number, number, number, number] = [0, 0, 0, 0];
  for (let i = 0; i + 3 < pixels.length; i += 16) for (let c = 0; c < 4; c++) sum[c as 0] += pixels[i + c] ?? 0;
  const total = sum[0] + sum[1] + sum[2] + sum[3] || 1;
  return [sum[0] / total, sum[1] / total, sum[2] / total, sum[3] / total];
}

/** World's splat terrain shader with a planet's 4 looks (also used by the generated zones, D28). */
export function groundShader(
  scene: Scene,
  name: string,
  looks: TerrainLook[],
  ground: BuzzEngine['ground'],
  terrain: EngineSettings['terrain'],
  palette: Record<string, string>,
  splat: Texture | RawTexture,
  ramp: Texture,
): ShaderMaterial {
  // Slopes show the planet's 4th look (its rock), not World's brown cliffs.
  const rock = looks[3]!;
  const buzz = { warm: ground.warm, cool: ground.cool, macro: ground.macro, cliff: rock.base, cliffShade: rock.shade };
  const realism = { ...terrain.realism, zones: { ...terrain.realism.zones, buzz } };
  const settings = { ...terrain, blendSharpness: ground.sharpness, realism } as EngineSettings['terrain'];
  return createTerrainMaterial(scene, name, looks, settings, 'buzz', { splat, ramp }, palette, NO_WATER, 1);
}

/** Sets the lighting uniforms of a ground shader (once per frame). */
export function lightGround(
  material: ShaderMaterial,
  l: { sunDir: { x: number; y: number; z: number }; daylight: number; nightTint: Color3; weatherLight: number; time: number; eye: Vector3; horizon?: Color3; groundHaze?: number },
  sun: Vector3,
): void {
  // The ground melts into the planet's own horizon colour with the distance (D30).
  if (l.horizon) material.setColor3('hazeColor', l.horizon);
  if (l.groundHaze !== undefined) material.setFloat('hazeDensity', l.groundHaze);
  sun.set(l.sunDir.x, l.sunDir.y, l.sunDir.z);
  material.setVector3('lightDir', sun);
  material.setFloat('daylight', l.daylight);
  material.setColor3('nightTint', l.nightTint);
  material.setFloat('weatherLight', l.weatherLight);
  material.setFloat('time', l.time);
  material.setVector3('eye', l.eye);
}

export interface PlanetGround {
  material: ShaderMaterial;
  /** Looks and their weights along the terrain border: the colour of the planet's body beyond it. */
  edge: { look: TerrainLook; weight: number }[];
  /** How much of each look the modelled centre shows overall: the whole planet keeps that mix (D32). */
  mean: number[];
  update(l: Parameters<typeof lightGround>[1]): void;
  dispose(): void;
}

/**
 * Puts World's splat terrain shader on the pipeline terrain mesh (D19): the mesh keeps its shape
 * and its UVs, the splat map of the zone mixes 4 palette looks with patterns and macro variation.
 */
export async function buildGround(
  scene: Scene,
  index: ManifestIndex,
  meshes: readonly AbstractMesh[],
  zone: { planet: string; splat: string; splatChannels?: readonly string[] },
  ground: BuzzEngine['ground'],
  terrain: EngineSettings['terrain'],
  palette: Record<string, string>,
  ramp: Texture,
): Promise<PlanetGround | null> {
  const looks = groundLooks(ground, zone.planet, zone.splatChannels);
  if (!looks || !index.has(zone.splat) || !meshes.length) return null;
  const response = await fetch(index.get(zone.splat).url);
  if (!response.ok) throw new Error(`${zone.splat}: HTTP ${response.status}`);
  const splat = splatTexture(scene, await response.arrayBuffer(), zone.splat);
  const material = groundShader(scene, `ground-${zone.planet}`, looks, ground, terrain, palette, splat, ramp);
  const previous = meshes.map((m) => m.material);
  for (const m of meshes) m.material = material;
  const sun = new Vector3();
  const weights = (splat.metadata as { edge: number[] }).edge;
  const edge = looks.map((look, i) => ({ look, weight: weights[i] ?? 0 }));
  return {
    material,
    edge,
    mean: (splat.metadata as { mean: number[] }).mean,
    update(l) {
      lightGround(material, l, sun);
    },
    dispose() {
      meshes.forEach((m, i) => (m.material = previous[i] ?? null));
      material.dispose(true, false);
      splat.dispose();
    },
  };
}
