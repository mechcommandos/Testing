import type { Scene } from '@babylonjs/core/scene';
import { ShaderMaterial, type IShaderMaterialOptions } from '@babylonjs/core/Materials/shaderMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector2, Vector3, Vector4 } from '@babylonjs/core/Maths/math.vector';
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { createWorldMaterial, type WorldEffect } from '../../shaders/materials.js';
import { ADAPTED_UNIFORMS, adaptSource } from '../../shaders/pipelineAdapt';
import { packLamps, type LampPool } from '../../shaders/lamps';
import type { SoftUniforms } from '../../shaders/soft';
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
  /** Camera position (rim light, distance haze). */
  eye?: Vector3;
}

/**
 * Shared materials built by the pipeline factory (src/shaders/materials.js), with adapted shaders.
 * One toon material per atlas keeps the material count, and therefore state changes, minimal.
 */
export class WorldMaterials {
  private readonly toon = new Map<string, ShaderMaterial>();
  /** Atlas of each shared toon material, so an outline material can match it. */
  private readonly inks = new Set<ShaderMaterial>();
  private readonly atlasOf = new Map<ShaderMaterial, { id: string; atlas: BaseTexture }>();
  private readonly all = new Set<ShaderMaterial>();
  private readonly sun = new Vector3(-0.4, 0.85, 0.35);
  private lamps = packLamps([]);
  /** Soft look (see shaders/soft.ts); neutral until `setSoft`: hard bands, no tint, rim or haze. */
  private readonly soft = { a: new Vector4(0.001, 0, 0, 0), b: new Vector4(0, 0, 0, 0), c: new Vector4(0, 0, 0, 0), sky: Color3.White(), bounce: Color3.White(), rim: Color3.White(), deep: Color3.White() };

  constructor(
    private readonly scene: Scene,
    private readonly ramp: BaseTexture,
    private readonly palette: Record<string, string>,
  ) {
    // The soft look reads between two bands of the ramp in one fetch: bilinear, clamped, no mipmaps.
    ramp.wrapU = Texture.CLAMP_ADDRESSMODE;
    ramp.wrapV = Texture.CLAMP_ADDRESSMODE;
    if (ramp instanceof Texture) ramp.updateSamplingMode(Texture.BILINEAR_SAMPLINGMODE);
  }

  create(effect: WorldEffect, atlas: BaseTexture | null = null): ShaderMaterial {
    const m = createWorldMaterial({ ShaderMaterial: AdaptedShaderMaterial, Color3 }, this.scene, effect, { atlas, ramp: this.ramp, palette: this.palette });
    m.setVector3('sunDir', this.sun);
    m.setColor3('nightTint', Color3.White());
    m.setFloat('weatherLight', 1);
    m.setFloat('wind', 1);
    m.setFloat('inkPush', 0);
    m.setFloat('inkPixels', 0);
    m.setVector2('inkScreen', new Vector2(1, 1));
    m.setColor3('horizonColor', Color3.White());
    m.setVector2('seaFade', new Vector2(1e5, 2e5));
    m.setVector3('eye', Vector3.Zero());
    this.applyLamps(m);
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
      this.atlasOf.set(m, { id: atlasId, atlas });
    }
    return m;
  }

  /**
   * The outline material matching a shared toon material (same atlas), or null for any other material.
   * pixels: line width on screen (CSS pixels); shade/mix: see the `inkShade` patch in pipelineAdapt.ts.
   */
  inkFor(toon: unknown, pixels: number, shade: number, mix: number, push: number): ShaderMaterial | null {
    const a = toon instanceof ShaderMaterial ? this.atlasOf.get(toon) : undefined;
    if (!a) return null;
    const m = this.shared('outline', a.id, a.atlas);
    // The pipeline widens the hull in model units; the line is widened on screen instead (inkPixels).
    m.setFloat('outlineWidth', 0);
    m.setFloat('inkPixels', pixels);
    this.inks.add(m);
    m.setVector2('inkShade', new Vector2(shade, mix));
    m.setFloat('inkPush', push);
    return m;
  }

  /** Screen size in CSS pixels, for the outline width (call on resize; cheap, only outline materials). */
  setInkScreen(width: number, height: number): void {
    for (const m of this.inks) m.setVector2('inkScreen', new Vector2(Math.max(1, width), Math.max(1, height)));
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

  setSoft(soft: SoftUniforms): void {
    this.soft.a.set(...soft.a);
    this.soft.b.set(...soft.b);
    this.soft.c.set(...soft.c);
    this.soft.sky.set(...soft.sky);
    this.soft.bounce.set(...soft.bounce);
    this.soft.rim.set(...soft.rim);
    this.soft.deep.set(...soft.deep);
  }

  /** Pushes the current lamps and soft look to a material that is not registered here (the terrain). */
  applyLamps(m: ShaderMaterial): void {
    m.setArray4('lampPool', this.lamps.pool);
    m.setArray4('lampTint', this.lamps.tint);
    const s = this.soft;
    m.setVector4('softA', s.a);
    m.setVector4('softB', s.b);
    m.setVector4('softC', s.c);
    m.setColor3('softSky', s.sky);
    m.setColor3('softBounce', s.bounce);
    m.setColor3('softRim', s.rim);
    m.setColor3('softDeep', s.deep);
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
      if (l.eye) m.setVector3('eye', l.eye);
      this.applyLamps(m);
    }
  }

  dispose(): void {
    for (const m of this.all) m.dispose(true, false);
    this.all.clear();
    this.toon.clear();
  }
}
