import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector2, Vector3, Vector4 } from '@babylonjs/core/Maths/math.vector';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import type { Scene as BScene } from '@babylonjs/core/scene';
import { decode } from 'fast-png';
import type { Zone, EngineSettings } from '../../data/schemas';
import { HeightField, gridNormals } from './heightfield';
import { SplatMap } from './splat';
import { terrainFragment, terrainVertex } from '../../shaders/terrain';

/** Decodes a heightmap PNG with full 16-bit precision (canvas decoding would truncate to 8 bits). */
export function decodeHeightmap(bytes: ArrayBuffer, zone: Zone): HeightField {
  const png = decode(new Uint8Array(bytes));
  if (png.channels !== 1) throw new Error(`${zone.heightmap}: expected a grayscale heightmap, got ${png.channels} channels`);
  const max = png.depth === 16 ? 65535 : 255;
  return new HeightField(png.data, png.width, png.height, zone.terrainMeters, max);
}

/**
 * Splat maps use the alpha channel as a 4th weight and 77 % of their pixels have alpha = 0.
 * Browser image decoding may premultiply (notably WebKit), which would wipe the RGB weights there,
 * so the PNG is decoded in JS and uploaded raw.
 */
export function createSplatTexture(scene: BScene, bytes: ArrayBuffer, zone: Zone): { texture: RawTexture; map: SplatMap } {
  const png = decode(new Uint8Array(bytes));
  if (png.channels !== 4 || png.depth !== 8) throw new Error(`${zone.splat}: expected an 8-bit RGBA splat map`);
  const pixels = new Uint8Array(png.data.buffer, png.data.byteOffset, png.data.byteLength);
  const texture = RawTexture.CreateRGBATexture(pixels, png.width, png.height, scene, false, false);
  texture.name = zone.splat;
  return { texture, map: new SplatMap(pixels, png.width, png.height, zone) };
}

export function createTerrain(
  scene: Scene,
  zone: Zone,
  field: HeightField,
  textures: { splat: BaseTexture; ramp: Texture },
  settings: EngineSettings,
  palette: Record<string, string>,
  waterLevel: number,
): { mesh: Mesh; material: ShaderMaterial } {
  const { positions, uvs, indices } = field.buildGrid(settings.terrain.subdivisions);
  const vd = new VertexData();
  vd.positions = positions;
  vd.indices = indices;
  vd.uvs = uvs;
  vd.normals = gridNormals(field, positions);
  const mesh = new Mesh(`terrain-${zone.id}`, scene);
  vd.applyToMesh(mesh, false);
  mesh.isPickable = true;
  mesh.freezeWorldMatrix();

  const t = settings.terrain;
  const looks = zone.splatChannels.map((name) => {
    const look = t.zoneChannels?.[zone.id]?.[name] ?? t.channels[name];
    if (!look) throw new Error(`No terrain look for splat channel ${name}`);
    return { name, ...look };
  });
  const material = createTerrainMaterial(scene, `terrain-${zone.id}`, looks, t, zone.id, textures, palette, waterLevel, zone.terrainMeters.height);
  mesh.material = material;
  return { mesh, material };
}

/** A splat channel's look: palette names for base / shade / accent, and pattern amounts. */
export interface TerrainLook {
  name: string;
  base: string;
  shade: string;
  accent: string;
  ripple: number;
  speckle: number;
}

/**
 * The splat terrain material on its own (Buzz puts it on the pipeline's terrain meshes):
 * 4 channel looks, macro variation, shoreline and lighting uniforms from `engine.terrain`.
 */
export function createTerrainMaterial(
  scene: Scene,
  name: string,
  channels: readonly TerrainLook[],
  t: EngineSettings['terrain'],
  realismZone: string,
  textures: { splat: BaseTexture; ramp: Texture },
  palette: Record<string, string>,
  waterLevel: number,
  terrainHeight: number,
): ShaderMaterial {
  const material = new ShaderMaterial(name, scene, { vertexSource: terrainVertex, fragmentSource: terrainFragment }, {
    attributes: ['position', 'normal', 'uv'],
    uniforms: [
      'world', 'worldViewProjection', 'lightDir', 'nightTint', 'weatherLight', 'daylight', 'time', 'waterLevel', 'wetHeight', 'foamWidth', 'sharpness', 'patternScale', 'origin',
      'cliffColor', 'cliffShade', 'warmColor', 'coolColor', 'snowColor', 'deepColor', 'hazeColor', 'underwaterColor', 'eye', 'macroStrength', 'snowLine', 'caustics', 'hazeDensity', 'underwater',
      'ripple', 'speckle', 'wetColor', 'foamColor',
      ...[0, 1, 2, 3].flatMap((i) => [`base${i}`, `shade${i}`, `accent${i}`]),
    ],
    samplers: ['splat', 'ramp'],
  });
  const color = (key: string) => {
    const hex = palette[key];
    if (!hex) throw new Error(`Unknown palette color ${key}`);
    return Color3.FromHexString(hex);
  };
  const ripple: number[] = [];
  const speckle: number[] = [];
  const looks: ChannelLook[] = [];
  channels.forEach((look, i) => {
    looks.push({ index: i, name: look.name, base: color(look.base), shade: color(look.shade), accent: color(look.accent) });
    material.setColor3(`base${i}`, color(look.base));
    material.setColor3(`shade${i}`, color(look.shade));
    material.setColor3(`accent${i}`, color(look.accent));
    ripple.push(look.ripple);
    speckle.push(look.speckle);
  });
  material.setVector4('ripple', new Vector4(...(ripple as [number, number, number, number])));
  material.setVector4('speckle', new Vector4(...(speckle as [number, number, number, number])));
  material.setColor3('wetColor', color(t.shoreline.wet));
  material.setColor3('foamColor', color(t.shoreline.foam));
  material.setFloat('wetHeight', t.shoreline.wetHeight);
  material.setFloat('foamWidth', t.shoreline.foamWidth);
  material.setFloat('sharpness', t.blendSharpness);
  material.setFloat('patternScale', t.patternScale);
  material.setFloat('waterLevel', waterLevel);
  material.setFloat('time', 0);
  material.setVector2('origin', Vector2.Zero());
  const r = t.realism;
  const zr = (r.zones as Record<string, (typeof r.zones)[keyof typeof r.zones]>)[realismZone] ?? {};
  material.setColor3('cliffColor', color(zr.cliff ?? r.cliff));
  material.setColor3('cliffShade', color(zr.cliffShade ?? r.cliffShade));
  material.setColor3('warmColor', color(zr.warm ?? r.warm));
  material.setColor3('coolColor', color(zr.cool ?? r.cool));
  material.setFloat('macroStrength', zr.macro ?? r.macro);
  material.setColor3('snowColor', color(r.snow));
  // Snow line as a fraction of the terrain height (the impostor's y offset is added by the caller).
  material.setFloat('snowLine', zr.snowLine !== undefined ? zr.snowLine * terrainHeight : 1e6);
  material.setColor3('deepColor', color(r.deep));
  material.setFloat('caustics', r.caustics);
  material.setColor3('hazeColor', color(r.haze));
  material.setFloat('hazeDensity', r.hazeDensity);
  material.setColor3('underwaterColor', color(r.underwaterHaze));
  material.setFloat('underwater', 0);
  material.setVector3('eye', Vector3.Zero());
  material.setTexture('splat', textures.splat);
  material.setTexture('ramp', textures.ramp);
  material.setVector3('lightDir', new Vector3(-0.4, 0.85, 0.35));
  material.setFloat('daylight', 1);
  material.setFloat('weatherLight', 1);
  material.setColor3('nightTint', Color3.White());
  material.backFaceCulling = false;
  channelLooks.set(material, looks);
  return material;
}

interface ChannelLook {
  index: number;
  name: string;
  base: Color3;
  shade: Color3;
  accent: Color3;
}
const channelLooks = new WeakMap<ShaderMaterial, ChannelLook[]>();

/** Seasons: the named splat channels (grass) lean toward `tint` by `amount`; others keep their look. */
export function tintTerrain(material: ShaderMaterial, channels: readonly string[], tint: Color3, amount: number): void {
  for (const l of channelLooks.get(material) ?? []) {
    const k = channels.includes(l.name) ? amount : 0;
    material.setColor3(`base${l.index}`, Color3.Lerp(l.base, tint, k));
    material.setColor3(`shade${l.index}`, Color3.Lerp(l.shade, tint, k * 0.8));
    material.setColor3(`accent${l.index}`, Color3.Lerp(l.accent, tint, k * 0.5));
  }
}
