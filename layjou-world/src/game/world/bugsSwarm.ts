import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { AssetLoader } from '../../core/loader';
import type { Bug, Gameplay } from '../../data/schemas';
import type { WorldMaterials } from './materials';
import { toonForModel } from './zone';
import { flutter, type Flyer } from '../activities/bugs';

interface Live extends Flyer {
  node: TransformNode;
  height: number;
}

/**
 * Butterflies around the player: up to maxActive, chosen among the bugs allowed for the biome and
 * time of day, fluttering around a home point. Models are instantiated on demand and disposed when caught.
 */
export class BugSwarm {
  readonly live: Live[] = [];
  private cooldown = 0;

  constructor(
    private readonly loader: AssetLoader,
    private readonly materials: WorldMaterials,
    private readonly s: Gameplay['bugs'],
    private readonly random: () => number,
    private readonly groundAt: (x: number, z: number) => number,
    private readonly okAt: (x: number, z: number) => boolean,
  ) {}

  private async spawn(bug: Bug, px: number, pz: number): Promise<void> {
    const [rMin, rMax] = this.s.spawnRadius;
    for (let tries = 0; tries < 6; tries++) {
      const a = this.random() * Math.PI * 2;
      const r = rMin + this.random() * (rMax - rMin);
      const x = px + Math.cos(a) * r;
      const z = pz + Math.sin(a) * r;
      if (!this.okAt(x, z)) continue;
      const container = await this.loader.model(bug.model);
      const material = await toonForModel(this.loader, this.materials, bug.model);
      const entries = container.instantiateModelsToScene((n) => `bug-${bug.id}:${n}`, false, { doNotInstantiate: true });
      const node = entries.rootNodes[0] as TransformNode;
      for (const m of node.getChildMeshes()) {
        m.material = material;
        m.isPickable = false;
      }
      for (const g of entries.animationGroups) g.start(true);
      node.rotationQuaternion = null;
      const [h0, h1] = this.s.height;
      this.live.push({ bug: bug.id, x, y: 0, z, phase: this.random() * 10, homeX: x, homeZ: z, node, height: h0 + this.random() * (h1 - h0) });
      return;
    }
  }

  /** Keeps the swarm populated with `allowed` bugs and moves them. */
  update(dt: number, time: number, allowed: readonly Bug[], player: { x: number; z: number }): void {
    // Bugs that are no longer allowed (time of day changed) fly away.
    for (let i = this.live.length - 1; i >= 0; i--) {
      if (!allowed.some((b) => b.id === this.live[i]!.bug)) this.remove(i);
    }
    this.cooldown -= dt;
    if (allowed.length && this.live.length < this.s.maxActive && this.cooldown <= 0) {
      this.cooldown = this.s.respawnSeconds / this.s.maxActive;
      const bug = allowed[Math.floor(this.random() * allowed.length)]!;
      void this.spawn(bug, player.x, player.z).catch(() => undefined);
    }
    for (const f of this.live) {
      const p = flutter(f, time, this.s.speed, f.height);
      f.x = p.x;
      f.z = p.z;
      f.y = this.groundAt(p.x, p.z) + p.y;
      f.node.position.set(f.x, f.y, f.z);
      f.node.rotation.y = p.yaw;
    }
  }

  remove(i: number): Flyer | null {
    const [f] = this.live.splice(i, 1);
    if (!f) return null;
    f.node.dispose(false, false);
    this.cooldown = this.s.respawnSeconds;
    return f;
  }
}
