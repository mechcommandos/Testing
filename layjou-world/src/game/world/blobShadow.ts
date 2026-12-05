import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { InstancedMesh } from '@babylonjs/core/Meshes/instancedMesh';
import '@babylonjs/core/Meshes/instancedMesh';
import { CreateDisc } from '@babylonjs/core/Meshes/Builders/discBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';

/** Soft round alpha falloff (0 at the rim), as RGBA bytes for a size × size texture. */
export function shadowPixels(size: number, strength: number): Uint8Array {
  const px = new Uint8Array(size * size * 4);
  const c = (size - 1) / 2;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.min(1, Math.hypot(x - c, y - c) / c);
      const a = (1 - d * d) ** 1.5 * strength;
      px[(y * size + x) * 4 + 3] = Math.round(a * 255);
    }
  return px;
}

/** How big the shadow is for a character `above` meters over the ground (shrinks, never vanishes). */
export function shadowScale(above: number): number {
  return Math.max(0.45, 1 - Math.max(0, above) * 0.16);
}

const UP = new Vector3(0, 0, 1);

/**
 * Round shadows under the characters: one soft disc, instanced (a single draw call for all of
 * them). They sit on the ground under the character, follow the slope and shrink during a jump,
 * which makes heights and landings readable for small children.
 */
export class BlobShadows {
  private readonly base: Mesh;

  constructor(scene: Scene, private readonly ground: (x: number, z: number) => number) {
    const tex = RawTexture.CreateRGBATexture(shadowPixels(32, 0.62), 32, 32, scene, false, false);
    tex.hasAlpha = true;
    const mat = new StandardMaterial('blob-shadow', scene);
    mat.diffuseColor = Color3.Black();
    mat.specularColor = Color3.Black();
    // A deep plum rather than grey-blue: shadows stay in the palette.
    mat.emissiveColor = new Color3(0.13, 0.09, 0.17);
    mat.disableLighting = true;
    mat.opacityTexture = tex;
    mat.backFaceCulling = false;
    mat.zOffset = -2;
    this.base = CreateDisc('blob-shadow', { radius: 0.5, tessellation: 20 }, scene);
    this.base.material = mat;
    this.base.isPickable = false;
    this.base.isVisible = false;
  }

  create(name: string): InstancedMesh {
    const inst = this.base.createInstance(`shadow-${name}`);
    inst.isPickable = false;
    inst.rotationQuaternion = new Quaternion();
    return inst;
  }

  /** Puts a shadow under (x, y, z); `size` is its diameter on the ground in meters. */
  place(shadow: InstancedMesh, x: number, y: number, z: number, size: number, visible = true): void {
    shadow.setEnabled(visible);
    if (!visible) return;
    const g = this.ground(x, z);
    const d = 0.3;
    const nx = -(this.ground(x + d, z) - this.ground(x - d, z)) / (2 * d);
    const nz = -(this.ground(x, z + d) - this.ground(x, z - d)) / (2 * d);
    // Steep steps (stairs, decks) would tilt the disc wildly: clamp the slope.
    const k = Math.min(1, 0.8 / Math.max(0.001, Math.hypot(nx, nz)));
    const n = new Vector3(nx * k, 1, nz * k).normalize();
    Quaternion.FromUnitVectorsToRef(UP, n, shadow.rotationQuaternion!);
    shadow.position.set(x, g + 0.04, z);
    const s = size * shadowScale(y - g);
    shadow.scaling.set(s, s, s);
  }
}
