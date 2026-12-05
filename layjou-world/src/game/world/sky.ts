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
  /** 1.5: fireflies wandering near the ground on clear nights (one more particle system, additive). */
  private readonly fireflies: ParticleSystem | null;
  private snow = false;

  constructor(
    scene: Scene,
    private readonly w: WeatherSettings,
    private readonly rainTexture: Texture | null,
    private readonly leafTexture: Texture | null = null,
    private readonly flies: { count: number; color: string; size: number } | null = null,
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

    this.fireflies = flies && flies.count > 0 ? new ParticleSystem('fireflies', flies.count, scene) : null;
    if (this.fireflies && flies) {
      const f = this.fireflies;
      if (rainTexture) f.particleTexture = rainTexture;
      const c = Color3.FromHexString(flies.color);
      f.minEmitBox = new Vector3(-9, 0.3, -9);
      f.maxEmitBox = new Vector3(9, 1.9, 9);
      f.direction1 = new Vector3(-1, -0.25, -1);
      f.direction2 = new Vector3(1, 0.35, 1);
      f.minEmitPower = 0.1;
      f.maxEmitPower = 0.35;
      f.minLifeTime = 4;
      f.maxLifeTime = 7;
      f.minSize = flies.size * 0.7;
      f.maxSize = flies.size * 1.3;
      // Fade in, glow, fade out: a slow blink.
      f.addColorGradient(0, new Color4(c.r, c.g, c.b, 0));
      f.addColorGradient(0.25, new Color4(c.r, c.g, c.b, 1));
      f.addColorGradient(0.6, new Color4(c.r, c.g, c.b, 0.35));
      f.addColorGradient(0.8, new Color4(c.r, c.g, c.b, 1));
      f.addColorGradient(1, new Color4(c.r, c.g, c.b, 0));
      f.blendMode = ParticleSystem.BLENDMODE_ADD;
      f.emitter = new Vector3(0, 0, 0);
      f.emitRate = 0;
      f.start();
    }
  }

  /** How many fireflies are born per second for the given light (0 by day, in the rain or when switched off). */
  static fireflyRate(count: number, daylight: number, rain: number, on: boolean): number {
    if (!on) return 0;
    const night = Math.max(0, Math.min(1, (0.3 - daylight) / 0.2));
    return (count / 5.5) * night * Math.max(0, 1 - rain * 2);
  }

  /** Fireflies gather around `at` (the child, at ground level). */
  updateFireflies(at: { x: number; y: number; z: number }, daylight: number, rain: number, on: boolean): void {
    if (!this.fireflies || !this.flies) return;
    (this.fireflies.emitter as Vector3).set(at.x, at.y, at.z);
    this.fireflies.emitRate = SkyWeather.fireflyRate(this.flies.count, daylight, rain, on);
  }

  get fireflyRateNow(): number {
    return this.fireflies?.emitRate ?? 0;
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
    this.fireflies?.dispose();
  }
}
