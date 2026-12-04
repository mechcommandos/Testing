import type { Scene } from '@babylonjs/core/scene';
import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { WeatherSettings } from '../../data/schemas';
import type { WeatherMix } from './weather';

/**
 * Weather visuals: one rain particle system that follows the camera (clouds are painted in the sky
 * dome, skyDome.ts, and follow the weather cover there).
 */
export class SkyWeather {
  private readonly rain: ParticleSystem;
  /** Seasonal petals, leaves or flakes drifting around the camera. */
  private readonly drift: ParticleSystem;
  private driftRate = 0;
  private snow = false;

  constructor(
    scene: Scene,
    private readonly w: WeatherSettings,
    private readonly rainTexture: Texture | null,
    private readonly leafTexture: Texture | null = null,
  ) {
    this.rain = new ParticleSystem('rain', Math.max(1, w.rainParticles), scene);
    if (rainTexture) this.rain.particleTexture = rainTexture;
    const a = w.rainArea / 2;
    this.rain.minEmitBox = new Vector3(-a, 12, -a);
    this.rain.maxEmitBox = new Vector3(a, 14, a);
    this.rain.direction1 = new Vector3(0.6, -1, 0.2);
    this.rain.direction2 = new Vector3(0.8, -1, 0.3);
    this.rain.minEmitPower = 14;
    this.rain.maxEmitPower = 18;
    this.rain.updateSpeed = 0.016;
    this.rain.minLifeTime = 0.8;
    this.rain.maxLifeTime = 1.0;
    this.rain.minSize = 0.07;
    this.rain.maxSize = 0.12;
    this.rain.minScaleY = 4;
    this.rain.maxScaleY = 6;
    this.rain.billboardMode = ParticleSystem.BILLBOARDMODE_STRETCHED;
    this.rain.color1 = new Color4(0.8, 0.9, 1, 0.55);
    this.rain.color2 = new Color4(0.7, 0.85, 1, 0.4);
    this.rain.colorDead = new Color4(0.7, 0.85, 1, 0);
    this.rain.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    this.rain.emitter = new Vector3(0, 0, 0);
    this.rain.emitRate = 0;
    this.rain.start();

    this.drift = new ParticleSystem('season-drift', 400, scene);
    if (rainTexture) this.drift.particleTexture = rainTexture;
    this.drift.minEmitBox = new Vector3(-a * 0.4, 1, -a * 0.4);
    this.drift.maxEmitBox = new Vector3(a * 0.4, 6, a * 0.4);
    this.drift.direction1 = new Vector3(-0.5, -1, -0.3);
    this.drift.direction2 = new Vector3(0.6, -1, 0.4);
    this.drift.minEmitPower = 0.6;
    this.drift.maxEmitPower = 1.1;
    this.drift.minLifeTime = 5;
    this.drift.maxLifeTime = 8;
    this.drift.minSize = 0.14;
    this.drift.maxSize = 0.26;
    this.drift.minAngularSpeed = -2;
    this.drift.maxAngularSpeed = 2;
    this.drift.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    this.drift.emitter = new Vector3(0, 0, 0);
    this.drift.emitRate = 0;
    this.drift.start();
  }

  /** Season look: drifting colour and rate (null = none), and rain falling as snow. */
  setSeason(drift: { color: string; rate: number } | null, snow: boolean): void {
    this.driftRate = drift?.rate ?? 0;
    // Petals and leaves flutter as leaves; snow flakes sparkle.
    const tex = snow ? this.rainTexture : (this.leafTexture ?? this.rainTexture);
    if (tex) this.drift.particleTexture = tex;
    if (drift) {
      const c = Color3.FromHexString(drift.color);
      this.drift.color1 = new Color4(c.r, c.g, c.b, 0.9);
      this.drift.color2 = new Color4(c.r * 0.9, c.g * 0.9, c.b * 0.9, 0.8);
      this.drift.colorDead = new Color4(c.r, c.g, c.b, 0);
    }
    if (snow === this.snow) return;
    this.snow = snow;
    const a = this.w.rainArea / 2;
    // Snow: slow, round, white flakes; rain: fast stretched drops.
    this.rain.direction1 = snow ? new Vector3(-0.3, -1, -0.2) : new Vector3(0.6, -1, 0.2);
    this.rain.direction2 = snow ? new Vector3(0.4, -1, 0.3) : new Vector3(0.8, -1, 0.3);
    this.rain.minEmitPower = snow ? 1.5 : 14;
    this.rain.maxEmitPower = snow ? 2.5 : 18;
    this.rain.minEmitBox = snow ? new Vector3(-a * 0.5, 2, -a * 0.5) : new Vector3(-a, 12, -a);
    this.rain.maxEmitBox = snow ? new Vector3(a * 0.5, 7, a * 0.5) : new Vector3(a, 14, a);
    this.rain.minLifeTime = snow ? 5 : 0.8;
    this.rain.maxLifeTime = snow ? 7 : 1.0;
    this.rain.minSize = snow ? 0.12 : 0.07;
    this.rain.maxSize = snow ? 0.22 : 0.12;
    this.rain.minScaleY = snow ? 1 : 4;
    this.rain.maxScaleY = snow ? 1 : 6;
    this.rain.billboardMode = snow ? ParticleSystem.BILLBOARDMODE_ALL : ParticleSystem.BILLBOARDMODE_STRETCHED;
    this.rain.color1 = snow ? new Color4(1, 1, 1, 0.9) : new Color4(0.8, 0.9, 1, 0.55);
    this.rain.color2 = snow ? new Color4(0.95, 0.97, 1, 0.8) : new Color4(0.7, 0.85, 1, 0.4);
  }

  get snowing(): boolean {
    return this.snow && this.raining;
  }

  update(mix: WeatherMix, cameraPos: { x: number; y: number; z: number }): void {
    (this.rain.emitter as Vector3).set(cameraPos.x, cameraPos.y, cameraPos.z);
    this.rain.emitRate = mix.rain * this.w.rainParticles * (this.snow ? 0.35 : 1);
    (this.drift.emitter as Vector3).set(cameraPos.x, cameraPos.y, cameraPos.z);
    // Fewer petals and leaves in the rain; snow flakes keep drifting.
    this.drift.emitRate = this.driftRate * (this.snow ? 1 : 1 - mix.rain * 0.8);
  }

  get raining(): boolean {
    return this.rain.emitRate > 1;
  }

  dispose(): void {
    this.rain.dispose();
    this.drift.dispose();
  }
}
