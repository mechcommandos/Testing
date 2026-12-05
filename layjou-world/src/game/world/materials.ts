import type { Scene } from '@babylonjs/core/scene';
import { ShaderMaterial, type IShaderMaterialOptions } from '@babylonjs/core/Materials/shaderMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector2, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture';
import { createWorldMaterial, type WorldEffect } from '../../shaders/materials.js';
import { ADAPTED_UNIFORMS, adaptSource } from '../../shaders/pipelineAdapt';
import { packLamps, type LampPool } from '../../shaders/lamps';
// The adapted shaders use Babylon's instancing includes; register them (tree-shaken build).
import '@babylonjs/core/Shaders/ShadersInclude/instancesDeclaration';
import '@babylonjs/core/Shaders/ShadersInclude/instancesVertex';

/** ShaderMaterial that adapts the pipeline sources on construction (see pipelineAdapt.ts). */
class AdaptedShaderMaterial extends ShaderMaterial {
  constructor(name: string, scene: Scene, src: { vertexSource: string; fragmentSource: string }, options: Partial<IShaderMaterialOptions>) {
    super(name, scene, adaptSource(src), { ...options, uniforms: [...(options.uniforms ?? []), ...ADAPTED_UNIFORMS] });
  }
}

export interface Lighting {
  time: number;
  daylight: number;
  sunDir: { x: number; y: number; z: number };
  /** Multiplier applied at night (already mixed with the night strength). */
  nightTint: Color3;
  weatherLight: number;
  wind: number;
  /** Sky horizon color: the far sea fades into it. */
  horizon: Color3;
}

/**
 * Shared materials built by the pipeline factory (src/shaders/materials.js), with adapted shaders.
 * One toon material per atlas keeps the material count, and therefore state changes, minimal.
 */
export class WorldMaterials {
  private readonly toon = new Map<string, ShaderMaterial>();
  private readonly all = new Set<ShaderMaterial>();
  private readonly sun = new Vector3(-0.4, 0.85, 0.35);
  private lamps = packLamps([]);

  constructor(
    private readonly scene: Scene,
    private readonly ramp: BaseTexture,
    private readonly palette: Record<string, string>,
  ) {}

  create(effect: WorldEffect, atlas: BaseTexture | null = null): ShaderMaterial {
    const m = createWorldMaterial({ ShaderMaterial: AdaptedShaderMaterial, Color3 }, this.scene, effect, { atlas, ramp: this.ramp, palette: this.palette });
    m.setVector3('sunDir', this.sun);
    m.setColor3('nightTint', Color3.White());
    m.setFloat('weatherLight', 1);
    m.setFloat('wind', 1);
    m.setColor3('horizonColor', Color3.White());
    m.setVector2('seaFade', new Vector2(1e5, 2e5));
    this.all.add(m);
    return m;
  }

  toonFor(atlasId: string, atlas: BaseTexture): ShaderMaterial {
    return this.shared('toon', atlasId, atlas);
  }

  /** Toon shading plus the pipeline's wind sway (vegetation). */
  grassFor(atlasId: string, atlas: BaseTexture): ShaderMaterial {
    return this.shared('grass', atlasId, atlas);
  }

  private shared(effect: WorldEffect, atlasId: string, atlas: BaseTexture): ShaderMaterial {
    const key = `${effect}:${atlasId}`;
    let m = this.toon.get(key);
    if (!m) {
      m = this.create(effect, atlas);
      this.toon.set(key, m);
    }
    return m;
  }

  /** Adds a custom shader material that uses the same lighting uniforms (procedural props). */
  register<T extends ShaderMaterial>(m: T): T {
    this.all.add(m);
    return m;
  }

  /** Local night lights (floodlights) seen by every shader, terrain included (see `applyLamps`). */
  setLamps(pools: readonly LampPool[]): void {
    this.lamps = packLamps(pools);
  }

  /** Pushes the current lamps to a material that is not registered here (the terrain). */
  applyLamps(m: ShaderMaterial): void {
    m.setArray4('lampPool', this.lamps.pool);
    m.setArray4('lampTint', this.lamps.tint);
  }

  /** Per-frame uniforms shared by every pipeline shader. */
  update(l: Lighting): void {
    this.sun.set(l.sunDir.x, l.sunDir.y, l.sunDir.z);
    for (const m of this.all) {
      m.setFloat('time', l.time);
      m.setFloat('daylight', l.daylight);
      m.setVector3('sunDir', this.sun);
      m.setColor3('nightTint', l.nightTint);
      m.setFloat('weatherLight', l.weatherLight);
      m.setFloat('wind', l.wind);
      m.setColor3('horizonColor', l.horizon);
      this.applyLamps(m);
    }
  }

  dispose(): void {
    for (const m of this.all) m.dispose(true, false);
    this.all.clear();
    this.toon.clear();
  }
}
