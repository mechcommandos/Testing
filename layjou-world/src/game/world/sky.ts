import type { Scene } from '@babylonjs/core/scene';
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem';
import { Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { WeatherSettings } from '../../data/schemas';
import type { WorldMaterials } from './materials';
import type { WeatherMix } from './weather';
import { rng } from './weather';

/**
 * Weather visuals: pipeline `cloud` planes drifting with the wind (the number shown follows the cloud
 * cover) and one rain particle system that follows the camera. 2 draw calls at most for the rain,
 * one per visible cloud.
 */
export class SkyWeather {
  private readonly clouds: Mesh[] = [];
  private readonly rain: ParticleSystem;
  private readonly span: number;

  constructor(
    scene: Scene,
    materials: WorldMaterials,
    private readonly w: WeatherSettings,
    rainTexture: Texture | null,
    worldSize: number,
  ) {
    const material = materials.create('cloud');
    material.backFaceCulling = false;
    const random = rng(w.seed + 1);
    this.span = worldSize * 1.5;
    for (let i = 0; i < w.cloudCount; i++) {
      const plane = CreatePlane(`cloud-${i}`, { size: w.cloudSize * (0.7 + random() * 0.6) }, scene);
      plane.rotation.x = Math.PI / 2; // face down so it is seen from below
      plane.position.set((random() - 0.5) * this.span, w.cloudHeight + random() * 8, (random() - 0.5) * this.span);
      plane.material = material;
      plane.isPickable = false;
      plane.applyFog = false;
      this.clouds.push(plane);
    }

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

  update(dt: number, mix: WeatherMix, cameraPos: { x: number; y: number; z: number }): void {
    const shown = Math.round(mix.clouds * this.clouds.length);
    const half = this.span / 2;
    this.clouds.forEach((c, i) => {
      c.setEnabled(i < shown);
      c.position.x += dt * mix.wind * 0.8;
      if (c.position.x > half) c.position.x -= this.span;
    });
    (this.rain.emitter as Vector3).set(cameraPos.x, cameraPos.y, cameraPos.z);
    this.rain.emitRate = mix.rain * this.w.rainParticles;
  }

  get raining(): boolean {
    return this.rain.emitRate > 1;
  }

  dispose(): void {
    for (const c of this.clouds) c.dispose();
    this.rain.dispose();
  }
}
