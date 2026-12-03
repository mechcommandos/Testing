import type { Scene } from '@babylonjs/core/scene';
import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem';
import { Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';

/** Short particle bursts for feedback (pickup sparkle, dug sand, shaken leaves). One system per texture. */
export class Bursts {
  private readonly systems = new Map<string, ParticleSystem>();

  constructor(private readonly scene: Scene) {}

  add(name: string, texture: Texture | null, color: string, gravity: number): void {
    const ps = new ParticleSystem(`burst-${name}`, 80, this.scene);
    if (texture) ps.particleTexture = texture;
    ps.emitter = new Vector3();
    ps.minEmitBox = new Vector3(-0.2, 0, -0.2);
    ps.maxEmitBox = new Vector3(0.2, 0.3, 0.2);
    ps.direction1 = new Vector3(-1, 2.5, -1);
    ps.direction2 = new Vector3(1, 4, 1);
    ps.minEmitPower = 0.6;
    ps.maxEmitPower = 1.2;
    ps.gravity = new Vector3(0, -gravity, 0);
    ps.minLifeTime = 0.35;
    ps.maxLifeTime = 0.7;
    ps.minSize = 0.12;
    ps.maxSize = 0.24;
    const c = Color4.FromHexString(`${color}ff`);
    ps.color1 = c;
    ps.color2 = c;
    ps.colorDead = new Color4(c.r, c.g, c.b, 0);
    ps.emitRate = 0;
    ps.manualEmitCount = 0;
    ps.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    ps.start();
    this.systems.set(name, ps);
  }

  emit(name: string, x: number, y: number, z: number, count = 18): void {
    const ps = this.systems.get(name);
    if (!ps) return;
    (ps.emitter as Vector3).set(x, y, z);
    ps.manualEmitCount = count;
  }
}
