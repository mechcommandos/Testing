// Type declarations for the pipeline-generated shader factory (src/shaders/materials.js).
import type { Scene } from '@babylonjs/core/scene';
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture';

export type WorldEffect = 'toon' | 'outline' | 'water' | 'grass' | 'sky' | 'cloud' | 'mist' | 'spore' | 'planet_sky' | 'crystal' | 'jelly' | 'rings' | 'weightless' | 'hyperspace';
export declare const effects: WorldEffect[];
export declare function shaderSource(effect: WorldEffect): { vertexSource: string; fragmentSource: string };
export interface BabylonNamespace {
  ShaderMaterial: typeof ShaderMaterial;
  Color3: { FromHexString(hex: string): unknown };
}
export declare function createWorldMaterial(
  B: BabylonNamespace,
  scene: Scene,
  effect: WorldEffect,
  options: { atlas?: BaseTexture | null; ramp?: BaseTexture | null; palette: Record<string, string> },
): ShaderMaterial;
