import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { WorldMaterials } from './materials';

/**
 * 1.6: coloured ink outlines around the characters (player, friends, visitors, festival guests).
 *
 * Each part of a rig gets a child "hull": the same geometry (shared, not copied), drawn with the
 * pipeline's `outline` effect, which pushes it out along the normals and keeps only its back faces.
 * The line is a dark shade of the part's own colour, so it reads as a soft edge rather than a black
 * stroke, and it follows the night and the haze like everything else.
 *
 * Cost: one draw call per outlined part (6 for a character). Only the characters near the camera are
 * outlined (`distance`), and how many depends on the graphics preset (none on low).
 */
export interface InkRules {
  /** Line width on screen, in CSS pixels (the same at any distance). */
  pixels: number;
  /** How far the hull is pushed away from the camera (m): hides lines inside a part, keeps the silhouette. */
  push: number;
  /** How dark the line is (multiplies the surface colour) and how much of the surface colour it keeps. */
  shade: number;
  mix: number;
  /** Characters farther than this from the camera are not outlined (m). */
  distance: number;
  /** Parts smaller than this share of the largest part (eyes, badges) get no line: faces stay clean. */
  minPart: number;
}

/** Which parts get a line: those at least `minPart` times as big as the biggest one (bounding radius). */
export function inkParts(radii: readonly number[], minPart: number): boolean[] {
  const biggest = Math.max(0, ...radii);
  return radii.map((r) => r > 0 && r >= biggest * minPart);
}

interface Outlined {
  root: TransformNode;
  hulls: Mesh[];
  on: boolean;
  /** Squared distance to the eye at the last update. */
  d2: number;
}

export class InkOutlines {
  private readonly list: Outlined[] = [];
  private readonly order: Outlined[] = [];
  /** At most this many characters outlined at once, the nearest to the camera. */
  private max = 0;
  /** Every part seen, with its size and whether it got a line (tests, tuning). */
  readonly parts: Array<{ root: string; part: string; radius: number; inked: boolean }> = [];

  constructor(
    private readonly materials: WorldMaterials,
    private readonly rules: InkRules,
  ) {}

  /** Outlines every toon part under `root` (parts with another material are left alone). */
  add(root: TransformNode): void {
    const hulls: Mesh[] = [];
    const parts = (root.getChildMeshes(false) as AbstractMesh[]).filter((m) => !m.name.endsWith(':ink') && m.getTotalVertices() > 0);
    root.computeWorldMatrix(true);
    const keep = inkParts(
      parts.map((m) => {
        m.computeWorldMatrix(true);
        return m.getBoundingInfo().boundingSphere.radiusWorld;
      }),
      this.rules.minPart,
    );
    for (const [i, part] of parts.entries()) {
      this.parts.push({ root: root.name, part: part.name, radius: Math.round(part.getBoundingInfo().boundingSphere.radiusWorld * 1000) / 1000, inked: keep[i]! });
      if (!keep[i]) continue;
      const ink = this.materials.inkFor(part.material, this.rules.pixels, this.rules.shade, this.rules.mix, this.rules.push);
      if (!ink || !('clone' in part)) continue;
      const hull = (part as Mesh).clone(`${part.name}:ink`, part, true);
      if (!hull) continue;
      hull.position.setAll(0);
      hull.rotationQuaternion = null;
      hull.rotation.setAll(0);
      hull.scaling.setAll(1);
      hull.material = ink;
      hull.isPickable = false;
      hull.checkCollisions = false;
      hull.setEnabled(false);
      hulls.push(hull);
    }
    if (hulls.length) this.list.push({ root, hulls, on: false, d2: Infinity });
  }

  /** Graphics preset: how many characters may be outlined at once (0 = none). */
  setMax(count: number): void {
    this.max = Math.max(0, Math.floor(count));
  }

  /** Number of characters outlined now (tests, debug). */
  get outlined(): number {
    return this.list.filter((o) => o.on).length;
  }

  /** Total hulls, drawn or not (tests). */
  get hulls(): number {
    return this.list.reduce((n, o) => n + o.hulls.length, 0);
  }

  /** Outlines the characters nearest the eye (up to the preset's count); forgets the ones that were removed. */
  update(eye: Vector3): void {
    for (let i = this.list.length - 1; i >= 0; i--) if (this.list[i]!.root.isDisposed()) this.list.splice(i, 1);
    const r2 = this.rules.distance * this.rules.distance;
    for (const o of this.list) {
      const p = o.root.getAbsolutePosition();
      const dx = p.x - eye.x;
      const dy = p.y - eye.y;
      const dz = p.z - eye.z;
      o.d2 = o.root.isEnabled() ? dx * dx + dy * dy + dz * dz : Infinity;
    }
    this.order.length = 0;
    for (const o of this.list) this.order.push(o);
    this.order.sort((a, b) => a.d2 - b.d2);
    this.order.forEach((o, rank) => {
      const want = rank < this.max && o.d2 < r2;
      if (want === o.on) return;
      o.on = want;
      for (const h of o.hulls) h.setEnabled(want);
    });
  }
}
