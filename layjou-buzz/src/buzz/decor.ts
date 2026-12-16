import { Matrix } from '@babylonjs/core/Maths/math.vector';
import type { Scene } from '@babylonjs/core/scene';
import type { Camera } from '@babylonjs/core/Cameras/camera';
import type { AudioSystem } from '../core/audio';
import type { AssetLoader } from '../core/loader';
import type { ManifestIndex } from '../core/manifest';
import { t } from '../core/i18n';
import type { Furniture } from '../data/schemas';
import { FurnitureView } from '../game/home/cabin';
import { CabinLayout, type LayoutState, type Rect } from '../game/home/layout';
import type { CircleCollider } from '../game/player/controller';
import type { WorldMaterials } from '../game/world/materials';
import { DecorUi } from '../ui/decorUi';
import type { ShipInterior } from './ship';

export type DecorTool = 'rotate' | 'color' | 'store' | 'done';

/** Pure: the floor rectangles of the fixed cabin stations (cabin space), grown by `pad`. */
export function stationRects(boxes: readonly { minX: number; maxX: number; minZ: number; maxZ: number }[], pad = 0): Rect[] {
  return boxes.map((b) => ({ minX: b.minX - pad, maxX: b.maxX + pad, minZ: b.minZ - pad, maxZ: b.maxZ + pad }));
}

/**
 * Decorating the ship's cabin (D18): World's layout grid, furniture view and decoration bar.
 * The fixed stations (console, workbench, greenhouse pot, kitchen, daybed) cannot be covered.
 */
export class ShipDecor {
  readonly layout: CabinLayout;
  private readonly view: FurnitureView;
  private readonly ui: DecorUi;
  private readonly furniture: Map<string, Furniture>;
  active = false;
  pick: string | null = null;
  selected: number | null = null;
  onEnter: () => void = () => undefined;
  onExit: () => void = () => undefined;
  /** After every edit worth saving (the player's colliders change too). */
  onChange: () => void = () => undefined;
  /** The place is taken, or the piece cannot turn there. */
  onFail: () => void = () => undefined;

  constructor(
    private readonly scene: Scene,
    loader: AssetLoader,
    materials: WorldMaterials,
    private readonly manifest: ManifestIndex,
    host: HTMLElement,
    world: readonly Furniture[],
    catalog: readonly string[],
    private readonly cabin: ShipInterior,
    private readonly step: number,
    private readonly audio: AudioSystem,
    private readonly sounds: { place: string | null; fail: string | null },
    saved: LayoutState | undefined,
    cabinId: string,
  ) {
    this.furniture = new Map(world.map((f) => [f.id, f]));
    const offered = catalog.map((id) => this.furniture.get(id)).filter((f): f is Furniture => !!f && f.variants.every((v) => manifest.has(v.model) && manifest.has(v.icon)));
    this.ui = new DecorUi(host, offered, manifest);
    this.view = new FurnitureView(loader, materials, this.furniture, { root: cabin.root, roof: [], floors: [], floorTop: cabin.floorY }, step);
    cabin.root.computeWorldMatrix(true);
    const boxes = cabin.parts
      .filter((p) => p.position.y > 0)
      .map((p) => {
        const { min, max } = p.getHierarchyBoundingVectors(true);
        return { minX: min.x, maxX: max.x, minZ: min.z, maxZ: max.z };
      });
    const state: LayoutState = saved ? { ...structuredClone(saved), cabin: cabinId } : { cabin: cabinId, items: [], nextUid: 1 };
    state.items = state.items.filter((i) => this.furniture.has(i.furniture));
    this.layout = new CabinLayout(cabin.bounds, step, this.view.size, state, stationRects(boxes, 0.05));
    this.ui.onPick = (id) => {
      this.pick = this.pick === id ? null : id;
      this.selected = null;
      this.status();
    };
    this.ui.onTool = (tool) => void this.tool(tool);
    this.ui.onNudge = (dx, dz) => {
      const it = this.selected !== null ? this.layout.get(this.selected) : undefined;
      if (it) void this.tap(it.x + dx * this.step, it.z + dz * this.step);
    };
    scene.getEngine().getRenderingCanvas()?.addEventListener('pointerdown', this.pointer);
  }

  /** Loads the saved furniture of the cabin. */
  async restore(): Promise<void> {
    for (const id of new Set(this.layout.state.items.map((i) => i.furniture))) await this.view.measure(id);
    await this.view.sync(this.layout);
  }

  get catalog(): string[] {
    return [...document.querySelectorAll<HTMLElement>('.lw-decor [data-furniture]')].map((b) => b.dataset.furniture ?? '');
  }

  /** Placed furniture as player colliders (cabin space). */
  colliders(): CircleCollider[] {
    return this.layout.state.items.map((it) => {
      const r = this.layout.rect(it);
      return { x: it.x, z: it.z, radius: Math.min(r.maxX - r.minX, r.maxZ - r.minZ) / 2, top: this.cabin.floorY + 0.8 };
    });
  }

  enter(): void {
    if (this.active) return;
    this.active = true;
    document.body.classList.add('lw-decorating');
    this.ui.active = true;
    this.status();
    this.onEnter();
  }

  exit(): void {
    if (!this.active) return;
    this.active = false;
    this.pick = null;
    this.selected = null;
    document.body.classList.remove('lw-decorating');
    this.ui.active = false;
    this.onExit();
  }

  private name(id: string): string {
    return t(`furniture.${id}`);
  }

  private status(): void {
    const sel = this.selected !== null ? this.layout.get(this.selected) : undefined;
    this.ui.setStatus(this.pick ? t('decor.placeHint', { item: this.name(this.pick) }) : sel ? t('decor.selected', { item: this.name(sel.furniture) }) : t('decor.pick'));
    this.ui.highlight(this.pick);
  }

  private play(id: string | null | undefined, volume?: number): void {
    if (id && this.manifest.has(id)) this.audio.play(id, volume);
  }

  private fail(): false {
    this.play(this.sounds.fail);
    this.onFail();
    this.ui.setStatus(t('decor.blocked'));
    return false;
  }

  private changed(): void {
    this.onChange();
  }

  /** A tap at cabin-space (x, z), optionally on a placed piece. */
  async tap(x: number, z: number, onUid?: number): Promise<boolean> {
    if (this.pick) {
      await this.view.measure(this.pick);
      const it = this.layout.place(this.pick, 0, x, z);
      if (!it) return this.fail();
      this.selected = it.uid;
      this.pick = null;
      await this.view.sync(this.layout);
      this.play(this.furniture.get(it.furniture)?.sound ?? this.sounds.place);
      this.changed();
    } else if (onUid !== undefined && onUid !== this.selected) {
      this.selected = onUid;
    } else if (this.selected !== null) {
      if (!this.layout.move(this.selected, x, z)) return this.fail();
      await this.view.sync(this.layout);
      this.play(this.furniture.get(this.layout.get(this.selected)!.furniture)?.sound ?? this.sounds.place, 0.6);
      this.changed();
    } else {
      const hit = this.layout.at(x, z);
      if (hit) this.selected = hit.uid;
    }
    this.status();
    return true;
  }

  async tool(tool: DecorTool): Promise<void> {
    if (tool === 'done') return this.exit();
    const it = this.selected !== null ? this.layout.get(this.selected) : undefined;
    if (!it) return;
    if (tool === 'rotate') {
      if (!this.layout.rotate(it.uid)) return void this.fail();
    } else if (tool === 'color') {
      it.variant = (it.variant + 1) % (this.furniture.get(it.furniture)?.variants.length ?? 1);
    } else {
      this.layout.remove(it.uid);
      this.selected = null;
    }
    this.play(this.sounds.place);
    await this.view.sync(this.layout);
    this.changed();
    this.status();
  }

  pickFurniture(id: string): void {
    this.ui.onPick(id);
  }

  /** Taps on the canvas: the floor plane (no floor mesh needed) or a placed piece. */
  private readonly pointer = (e: PointerEvent): void => {
    if (!this.active || !this.cabin.root.isEnabled()) return;
    const camera = this.scene.activeCamera as Camera | null;
    if (!camera) return;
    const hit = this.scene.pick(e.offsetX, e.offsetY, (m) => this.view.byMesh.has(m), false, camera);
    const uid = hit?.hit && hit.pickedMesh ? this.view.byMesh.get(hit.pickedMesh) : undefined;
    const ray = this.scene.createPickingRay(e.offsetX, e.offsetY, Matrix.Identity(), camera);
    if (Math.abs(ray.direction.y) < 1e-4) return;
    const k = (this.cabin.floorY - ray.origin.y) / ray.direction.y;
    if (k <= 0) return;
    void this.tap(ray.origin.x + ray.direction.x * k, ray.origin.z + ray.direction.z * k, uid);
  };

  dispose(): void {
    this.scene.getEngine().getRenderingCanvas()?.removeEventListener('pointerdown', this.pointer);
  }
}
