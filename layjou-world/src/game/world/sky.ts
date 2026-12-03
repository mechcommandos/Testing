import type { Scene } from '@babylonjs/core/scene';
import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem';
import { Color4 } from '@babylonjs/core/Maths/math.color';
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

  constructor(
    scene: Scene,
    private readonly w: WeatherSettings,
    rainTexture: Texture | null,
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
  }

  update(mix: WeatherMix, cameraPos: { x: number; y: number; z: number }): void {
    (this.rain.emitter as Vector3).set(cameraPos.x, cameraPos.y, cameraPos.z);
    this.rain.emitRate = mix.rain * this.w.rainParticles;
  }

  get raining(): boolean {
    return this.rain.emitRate > 1;
  }

  dispose(): void {
    this.rain.dispose();
  }
}
