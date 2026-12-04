import { Color3 } from '@babylonjs/core/Maths/math.color';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import type { AssetContainer } from '@babylonjs/core/assetContainer';
import type { Garment } from '../../data/schemas';
import type { CharacterRig } from './rig';

/** Where an accessory is worn; the pipeline sockets map onto three wardrobe slots. */
export type AccessorySlot = 'head' | 'body' | 'feet';
export const ACCESSORY_SLOTS: readonly AccessorySlot[] = ['head', 'body', 'feet'];

export function slotOf(g: Pick<Garment, 'socket'>): AccessorySlot | null {
  if (g.socket === 'head') return 'head';
  if (g.socket === 'body') return 'body';
  if (g.socket === 'leg-left' || g.socket === 'leg-right') return 'feet';
  return null;
}

/** "cap-3" → "cap": the family name used for labels ("Casquette 3"). */
export function familyOf(id: string): string {
  return id.replace(/-\d+$/, '');
}

export interface Box {
  min: [number, number, number];
  max: [number, number, number];
}
export interface Fit {
  position: [number, number, number];
  scale: number;
  roll: number;
}

/**
 * Places a garment on its socket mesh, from both bounding boxes (local spaces). The offsets of
 * clothes.json were made for another body shape and leave scarves, bows and slippers inside the
 * characters (see MISSING_ASSETS.md), so each family is fitted to the real socket instead.
 */
export function fitOnSocket(family: string, socket: Box, garment: Box): Fit {
  const [sx0, sy0, sz0] = socket.min;
  const [sx1, sy1, sz1] = socket.max;
  const [gx0, gy0, gz0] = garment.min;
  const [gx1, , gz1] = garment.max;
  const sHalfW = (sx1 - sx0) / 2;
  const gHalfW = Math.max((gx1 - gx0) / 2, 1e-3);
  const cx = (sx0 + sx1) / 2;
  const cz = (sz0 + sz1) / 2;
  switch (family) {
    case 'cap': {
      const k = (sHalfW * 0.8) / gHalfW;
      return { position: [cx, sy1 - 0.24 - gy0 * k, cz], scale: k, roll: 0 };
    }
    case 'bow': {
      const k = 1.4;
      return { position: [cx + sHalfW * 0.5, sy1 - 0.2 - gy0 * k, cz + 0.04], scale: k, roll: -0.45 };
    }
    case 'scarf': {
      const k = Math.max(1, (sHalfW * 1.12) / gHalfW);
      return { position: [cx, sy1 - 0.12 - gy0 * k, cz], scale: k, roll: 0 };
    }
    case 'apron': {
      const k = Math.max(1, (sHalfW * 1.25) / (gHalfW * 2));
      return { position: [cx, sy0 + 0.1 - gy0 * k, sz1 + 0.012 - gz0 * k], scale: k, roll: 0 };
    }
    case 'bag':
      return { position: [sx1 + 0.03 - gx0, sy0 + 0.12 - gy0, cz - (gz0 + gz1) / 2], scale: 1, roll: 0 };
    case 'slipper': {
      const k = Math.max(1.1, (sHalfW * 1.18) / gHalfW);
      return { position: [cx, sy0 - 0.02 - gy0 * k, cz - ((gz0 + gz1) / 2) * k], scale: k, roll: 0 };
    }
    default:
      return { position: [cx, sy1, cz], scale: 1, roll: 0 };
  }
}

export interface Worn {
  id: string;
  dye: string;
}
export type Outfit = Record<AccessorySlot, Worn | null>;
export const NO_ACCESSORIES: Outfit = { head: null, body: null, feet: null };

/** Multiplies the vertex colours (COLOR_0) by the dye, on a private copy of the geometry. */
export function dyeColors(base: Float32Array | number[], dye: string): Float32Array {
  const c = Color3.FromHexString(dye);
  const out = Float32Array.from(base);
  for (let i = 0; i < out.length; i += 4) {
    out[i] = out[i]! * c.r;
    out[i + 1] = out[i + 1]! * c.g;
    out[i + 2] = out[i + 2]! * c.b;
  }
  return out;
}

/**
 * Accessories (clothes.json) worn by the player: each one is attached to the rig node named
 * "<character>-<socket>" at the garment's offset, as the asset pipeline defines it. Slippers go
 * on both feet (the data only names the left leg: the right one mirrors it).
 */
export class Accessories {
  private readonly nodes = new Map<AccessorySlot, TransformNode[]>();
  private rig: CharacterRig | null = null;
  private outfit: Outfit = { ...NO_ACCESSORIES };
  private version = 0;

  constructor(
    private readonly garments: ReadonlyMap<string, Garment>,
    private readonly load: (model: string) => Promise<AssetContainer>,
    private readonly material: ShaderMaterial,
  ) {}

  get current(): Outfit {
    return { ...this.outfit };
  }

  /** Re-attaches everything to a new rig (after a skin change). */
  async attach(rig: CharacterRig): Promise<void> {
    this.rig = rig;
    await this.apply(this.outfit);
  }

  /** Wears this outfit (null slots are emptied). Later calls win over slower earlier ones. */
  async apply(outfit: Outfit): Promise<void> {
    this.outfit = { ...outfit };
    const version = ++this.version;
    for (const slot of ACCESSORY_SLOTS) {
      for (const n of this.nodes.get(slot) ?? []) n.dispose();
      this.nodes.delete(slot);
    }
    if (!this.rig) return;
    const rig = this.rig;
    await Promise.all(
      ACCESSORY_SLOTS.map(async (slot) => {
        const worn = outfit[slot];
        const g = worn && this.garments.get(worn.id);
        if (!worn || !g) return;
        const sockets = slot === 'feet' ? ['leg-left', 'leg-right'] : [g.socket];
        const container = await this.load(g.model);
        if (version !== this.version || rig !== this.rig) return;
        const made: TransformNode[] = [];
        for (const [i, socket] of sockets.entries()) {
          const target = rig.root.getChildMeshes(false).find((m) => m.name.endsWith(`-${socket}`));
          if (!target) continue;
          const inst = container.instantiateModelsToScene((n) => `${n}-worn-${slot}-${i}`, false, { doNotInstantiate: true });
          const root = inst.rootNodes[0] as TransformNode;
          root.parent = target;
          root.rotationQuaternion = null;
          const meshes = root.getChildMeshes(false);
          const gb = meshes[0]?.getBoundingInfo().boundingBox;
          const sb = target.getBoundingInfo().boundingBox;
          const fit = fitOnSocket(
            familyOf(g.id),
            { min: [sb.minimum.x, sb.minimum.y, sb.minimum.z], max: [sb.maximum.x, sb.maximum.y, sb.maximum.z] },
            gb ? { min: [gb.minimum.x, gb.minimum.y, gb.minimum.z], max: [gb.maximum.x, gb.maximum.y, gb.maximum.z] } : { min: [0, 0, 0], max: [0, 0, 0] },
          );
          root.position.set(...fit.position);
          root.scaling.setAll(fit.scale);
          root.rotation.set(0, 0, fit.roll);
          for (const m of meshes) {
            if (!(m instanceof Mesh)) continue;
            const colors = m.getVerticesData(VertexBuffer.ColorKind);
            m.makeGeometryUnique();
            if (colors) m.setVerticesData(VertexBuffer.ColorKind, dyeColors(colors, worn.dye));
            m.material = this.material;
            m.isPickable = false;
          }
          made.push(root);
        }
        this.nodes.set(slot, made);
      }),
    );
  }

  /** Hidden in places where clothes would look odd (none yet; kept for diving or decor views). */
  setVisible(on: boolean): void {
    for (const list of this.nodes.values()) for (const n of list) n.setEnabled(on);
  }
}
