import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import type { Scene as BScene } from '@babylonjs/core/scene';
import { decode } from 'fast-png';
import type { Zone, EngineSettings } from '../../data/schemas';
import { HeightField, gridNormals } from './heightfield';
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
export function createSplatTexture(scene: BScene, bytes: ArrayBuffer, id: string): RawTexture {
  const png = decode(new Uint8Array(bytes));
  if (png.channels !== 4 || png.depth !== 8) throw new Error(`${id}: expected an 8-bit RGBA splat map`);
  const tex = RawTexture.CreateRGBATexture(new Uint8Array(png.data.buffer, png.data.byteOffset, png.data.byteLength), png.width, png.height, scene, false, false);
  tex.name = id;
  return tex;
}

export function createTerrain(
  scene: Scene,
  zone: Zone,
  field: HeightField,
  textures: { splat: BaseTexture; ramp: Texture },
  settings: EngineSettings,
  palette: Record<string, string>,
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

  const material = new ShaderMaterial(`terrain-${zone.id}`, scene, { vertexSource: terrainVertex, fragmentSource: terrainFragment }, {
    attributes: ['position', 'normal', 'uv'],
    uniforms: ['world', 'worldViewProjection', 'c0', 'c1', 'c2', 'c3', 'lightDir', 'daylight'],
    samplers: ['splat', 'ramp'],
  });
  zone.splatChannels.forEach((channel, i) => {
    const key = settings.terrain.channelColors[channel];
    const hex = key ? palette[key] : undefined;
    if (!hex) throw new Error(`No palette color for splat channel ${channel}`);
    material.setColor3(`c${i}`, Color3.FromHexString(hex));
  });
  material.setTexture('splat', textures.splat);
  material.setTexture('ramp', textures.ramp);
  material.setVector3('lightDir', new Vector3(-0.4, 0.85, 0.35));
  material.setFloat('daylight', 1);
  material.backFaceCulling = false;
  mesh.material = material;
  return { mesh, material };
}
