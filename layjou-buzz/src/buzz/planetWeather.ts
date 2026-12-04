import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture';
import type { Scene } from '@babylonjs/core/scene';
import type { BuzzWeatherState } from '../data/buzzSchemas';

/**
 * Space weather visuals: one particle system (one draw call) drifting the zone's particle texture
 * around the player — dew rising on Pastelia, petals falling, glints, bubbles, confetti.
 * The look follows the weather state; the rate fades in and out with the weather blend.
 */
export class PlanetWeatherFx {
  private readonly ps: ParticleSystem;
  private rate = 0;
  private target = 0;

  constructor(
    scene: Scene,
    texture: BaseTexture | null,
    private readonly palette: Record<string, string>,
    /** Fewer particles on the low quality preset. */
    private readonly scale = 1,
  ) {
    this.ps = new ParticleSystem('planet-weather', 260, scene);
    if (texture) this.ps.particleTexture = texture;
    this.ps.minEmitBox = new Vector3(-7, -0.5, -7);
    this.ps.maxEmitBox = new Vector3(7, 4, 7);
    this.ps.minLifeTime = 4;
    this.ps.maxLifeTime = 7;
    this.ps.minAngularSpeed = -1.5;
    this.ps.maxAngularSpeed = 1.5;
    this.ps.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    this.ps.emitter = new Vector3(0, 0, 0);
    this.ps.emitRate = 0;
    this.ps.start();
  }

  /** New weather mood: direction, size and colour at once; the rate ramps in update(). */
  set(state: BuzzWeatherState): void {
    const c = Color3.FromHexString(this.palette[state.tint] ?? '#ffffff');
    this.ps.color1 = new Color4(c.r, c.g, c.b, 0.9);
    this.ps.color2 = new Color4(Math.min(1, c.r * 1.1), Math.min(1, c.g * 1.1), Math.min(1, c.b * 1.1), 0.75);
    this.ps.colorDead = new Color4(c.r, c.g, c.b, 0);
    this.ps.minSize = state.size * 0.7;
    this.ps.maxSize = state.size * 1.3;
    const w = state.wind * 0.25;
    this.ps.direction1 = new Vector3(-w, state.rise, -w * 0.6);
    this.ps.direction2 = new Vector3(w, state.rise * 1.3, w * 0.6);
    this.ps.minEmitPower = 0.6;
    this.ps.maxEmitPower = 1;
    this.target = state.particles * this.scale;
  }

  update(dt: number, around: { x: number; y: number; z: number }, visible: boolean): void {
    (this.ps.emitter as Vector3).set(around.x, around.y, around.z);
    const goal = visible ? this.target : 0;
    this.rate += (goal - this.rate) * Math.min(1, dt / 3);
    this.ps.emitRate = this.rate < 0.5 ? 0 : this.rate;
  }

  get emitRate(): number {
    return this.ps.emitRate;
  }

  dispose(): void {
    this.ps.dispose(false);
  }
}
