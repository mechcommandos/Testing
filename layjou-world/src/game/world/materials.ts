import type { Scene } from '@babylonjs/core/scene';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture';
import { createWorldMaterial, type WorldEffect } from '../../shaders/materials.js';

/**
 * Shared materials built from the pipeline shaders (src/shaders/materials.js).
 * One toon material per atlas keeps the material count, and therefore draw-call state changes, minimal.
 */
export class WorldMaterials {
  private readonly toon = new Map<string, ShaderMaterial>();
  private readonly animated = new Set<ShaderMaterial>();

  constructor(
    private readonly scene: Scene,
    private readonly ramp: BaseTexture,
    private readonly palette: Record<string, string>,
  ) {}

  create(effect: WorldEffect, atlas: BaseTexture | null = null): ShaderMaterial {
    const m = createWorldMaterial({ ShaderMaterial, Color3 }, this.scene, effect, { atlas, ramp: this.ramp, palette: this.palette });
    this.animated.add(m);
    return m;
  }

  toonFor(atlasId: string, atlas: BaseTexture): ShaderMaterial {
    let m = this.toon.get(atlasId);
    if (!m) {
      m = this.create('toon', atlas);
      this.toon.set(atlasId, m);
    }
    return m;
  }

  /** Per-frame uniforms shared by every pipeline shader. */
  update(timeSeconds: number, daylight: number): void {
    for (const m of this.animated) {
      m.setFloat('time', timeSeconds);
      m.setFloat('daylight', daylight);
    }
  }
}
