import { CreateDisc } from '@babylonjs/core/Meshes/Builders/discBuilder';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Observer } from '@babylonjs/core/Misc/observable';
import type { Camera } from '@babylonjs/core/Cameras/camera';
import type { Scene } from '@babylonjs/core/scene';
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture';
import type { WorldMaterials } from '../game/world/materials';

const css = `
.lb-warp{position:fixed;inset:0;z-index:25;pointer-events:none;background:#1d2350;opacity:0;transition:opacity .45s}
.lb-warp.on{opacity:1}
.lb-warp p{position:absolute;left:0;right:0;bottom:22vh;margin:0;text-align:center;color:#fff8eb;font:400 calc(30px*var(--lw-scale,1)) Marcellus,Georgia,serif;letter-spacing:.06em;text-shadow:0 2px 10px #0008}
.lb-warp.tunnel{background:transparent}
@media (prefers-reduced-motion:reduce){.lb-warp{transition:opacity .2s}}
`;

export interface WarpOptions {
  /** No tunnel animation: a short fade to the night colour and back (accessibility, D13). */
  reducedMotion: boolean;
  /** Shortest tunnel, so the trip reads as a trip even when the planet is already cached. */
  minMs: number;
  /** Text shown during the trip (destination name). */
  label: string;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Hyperspace: the pipeline's `hyperspace` ribbon shader on a disc in front of the camera, while the
 * next planet streams in. The work (loading, scene swap) runs under the tunnel; its result is returned.
 */
export class Hyperspace {
  private disc: Mesh | null = null;
  private follow: Observer<Scene> | null = null;
  private readonly veil = document.createElement('div');
  private readonly text = document.createElement('p');
  active = false;

  constructor(
    private readonly scene: Scene,
    private readonly materials: WorldMaterials,
    host: HTMLElement,
    /** Any loaded texture: the shader declares an atlas sampler even though the ribbons do not read it. */
    private readonly atlas: BaseTexture,
  ) {
    if (!document.getElementById('lb-warp-css')) {
      const s = document.createElement('style');
      s.id = 'lb-warp-css';
      s.textContent = css;
      document.head.append(s);
    }
    this.veil.className = 'lb-warp';
    this.veil.setAttribute('role', 'status');
    this.veil.append(this.text);
    host.append(this.veil);
  }

  private ensureDisc(camera: Camera): Mesh {
    if (!this.disc) {
      const disc = CreateDisc('hyperspace', { radius: 0.98, tessellation: 48 }, this.scene);
      const material = this.materials.create('hyperspace', this.atlas);
      material.backFaceCulling = false;
      disc.material = material;
      disc.isPickable = false;
      disc.renderingGroupId = 1;
      disc.billboardMode = TransformNode.BILLBOARDMODE_ALL;
      disc.alwaysSelectAsActiveMesh = true;
      this.disc = disc;
    }
    const disc = this.disc;
    // Kept 0.9 m in front of the camera every frame (the scene is right-handed: forward is -Z).
    this.follow?.remove();
    this.follow = this.scene.onBeforeRenderObservable.add(() => {
      const forward = camera.getDirection(Vector3.Forward(this.scene.useRightHandedSystem));
      disc.position.copyFrom(camera.position).addInPlace(forward.scaleInPlace(0.9));
    });
    return disc;
  }

  async run<T>(camera: Camera, work: () => Promise<T>, options: WarpOptions): Promise<T> {
    this.active = true;
    this.text.textContent = options.label;
    const started = performance.now();
    try {
      if (options.reducedMotion) {
        this.veil.classList.remove('tunnel');
        this.veil.classList.add('on');
        await wait(220);
        const result = await work();
        this.veil.classList.remove('on');
        return result;
      }
      // Fade to night, start the tunnel, then fade the veil out to reveal it.
      this.veil.classList.add('on');
      await wait(450);
      const disc = this.ensureDisc(camera);
      disc.setEnabled(true);
      this.veil.classList.add('tunnel');
      const result = await work();
      const left = options.minMs - (performance.now() - started);
      if (left > 0) await wait(left);
      this.veil.classList.remove('tunnel');
      await wait(450);
      disc.setEnabled(false);
      this.follow?.remove();
      this.follow = null;
      this.veil.classList.remove('on');
      return result;
    } catch (e) {
      this.disc?.setEnabled(false);
      this.follow?.remove();
      this.follow = null;
      this.veil.classList.remove('on', 'tunnel');
      throw e;
    } finally {
      this.active = false;
    }
  }

  dispose(): void {
    this.follow?.remove();
    this.disc?.dispose();
    this.veil.remove();
  }
}
