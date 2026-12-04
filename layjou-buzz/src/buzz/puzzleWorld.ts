import type { Scene } from '@babylonjs/core/scene';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Interface } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import type { AssetLoader } from '../core/loader';
import type { InputManager } from '../game/input/input';
import type { Target } from '../game/interaction/targets';
import type { WorldMaterials } from '../game/world/materials';
import type { BuzzData } from './data';
import type { PlanetScene } from './planetScene';
import { t } from '../core/i18n';
import { Modal } from '../ui/itemsUi';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { placeModel } from './planetScene';
import { PuzzleRun, puzzleProps, puzzleResult, type Outcome } from './puzzles';

const TURN_SPEED = 6;

/** A planet puzzle in the world (D21): the props it uses, the result that appears, the thing carried. */
export class PuzzleWorld {
  private readonly nodes = new Map<string, TransformNode>();
  private carried: TransformNode | null = null;
  private bob = 0;
  /** Light beams of the mirrors (D25, M-16): one per mirror, to its receiver once it is aligned. */
  private readonly beams = new Map<string, Mesh>();
  private beamMaterial: StandardMaterial | null = null;

  private constructor(readonly run: PuzzleRun) {}

  static async build(
    scene: Scene,
    data: BuzzData,
    run: PuzzleRun,
    planet: PlanetScene,
    loader: AssetLoader,
    materials: WorldMaterials,
    palette: Record<string, string>,
    carry: { model: string; scale: number } | undefined,
  ): Promise<PuzzleWorld> {
    const w = new PuzzleWorld(run);
    const zone = data.zones.get(planet.planet);
    const receivers = 'mirrors' in run.puzzle ? run.puzzle.mirrors.map((m) => m.receiver) : [];
    const wanted = new Set([...puzzleProps(run.puzzle), puzzleResult(run.puzzle) ?? '', ...receivers]);
    zone?.props.forEach((p, i) => {
      const node = planet.props[i];
      if (node && wanted.has(p.model) && !w.nodes.has(p.model)) w.nodes.set(p.model, node);
    });
    // Mirrors turn: their frozen matrices are released (two small props).
    if ('mirrors' in run.puzzle) {
      for (const m of run.puzzle.mirrors) {
        const node = w.nodes.get(m.model);
        node?.unfreezeWorldMatrix();
        for (const c of node?.getChildMeshes() ?? []) c.unfreezeWorldMatrix();
        if (!node) continue;
        if (!w.beamMaterial) {
          const mat = new StandardMaterial(`beam-${run.puzzle.id}`, scene);
          mat.diffuseColor = Color3.Black();
          mat.specularColor = Color3.Black();
          mat.emissiveColor = Color3.FromHexString(palette.butter ?? '#ffe08a');
          mat.disableLighting = true;
          mat.alpha = 0.7;
          w.beamMaterial = mat;
        }
        const beam = CreateBox(`beam-${m.model}`, { width: 0.09, height: 0.09, depth: 1 }, scene);
        beam.material = w.beamMaterial;
        beam.isPickable = false;
        beam.parent = node.parent;
        w.beams.set(m.model, beam);
      }
    }
    if (carry) {
      try {
        const node = await placeModel(scene, loader, materials, palette, carry.model, `carried-${run.puzzle.id}`, 'toon');
        node.scaling.setAll(carry.scale);
        for (const m of node.getChildMeshes()) m.isPickable = false;
        w.carried = node;
      } catch {
        w.carried = null;
      }
    }
    w.apply(true);
    return w;
  }

  /** Shows the state: result prop, collected washers, mirror angles (snapped when `snap`). */
  apply(snap = false): void {
    const result = puzzleResult(this.run.puzzle);
    if (result) this.nodes.get(result)?.setEnabled(this.run.solved);
    if (this.run.kind === 'assemble' && !('mirrors' in this.run.puzzle)) {
      this.run.puzzle.items.forEach((m) => this.nodes.get(m)?.setEnabled(this.run.active(m)));
    }
    if (snap && 'mirrors' in this.run.puzzle) {
      for (const m of this.run.puzzle.mirrors) {
        const node = this.nodes.get(m.model);
        if (node) node.rotation.y = this.mirrorYaw(m.model);
      }
    }
    this.carried?.setEnabled(this.run.carrying);
  }

  /** Where the carried bubble or pompom floats (null when there is none or it is hidden). */
  get carriedAt(): { x: number; y: number; z: number } | null {
    const c = this.carried;
    return c?.isEnabled() ? { x: c.position.x, y: c.position.y, z: c.position.z } : null;
  }

  /** Mirrors whose beam reaches its receiver (tests). */
  get litBeams(): number {
    return [...this.beams.values()].filter((b) => b.scaling.x > 1).length;
  }

  /** Whether the result prop is shown (null for the mirrors). */
  get resultShown(): boolean | null {
    const result = puzzleResult(this.run.puzzle);
    return result ? (this.nodes.get(result)?.isEnabled() ?? false) : null;
  }

  private mirrorYaw(model: string): number {
    const p = this.run.puzzle;
    if (!('mirrors' in p)) return 0;
    const m = p.mirrors.find((x) => x.model === model)!;
    return m.yaw + (this.run.angle(model) * p.turnDegrees * Math.PI) / 180;
  }

  touch(model: string): Outcome {
    const out = this.run.touch(model);
    this.apply();
    return out;
  }

  place(item: number, slot: number): Outcome {
    const out = this.run.place(item, slot);
    this.apply();
    return out;
  }

  /** Interaction targets: the props that still answer. */
  targets(): Target[] {
    const p = this.run.puzzle;
    const out: Target[] = [];
    for (const model of puzzleProps(p)) {
      const node = this.nodes.get(model);
      if (!node || !this.run.active(model)) continue;
      const isTarget = !('mirrors' in p) && model === p.target;
      const role = this.run.kind === 'mirrors' ? 'mirror' : isTarget ? 'target' : 'item';
      out.push({
        id: `puzzle:${model}`,
        kind: 'station',
        x: node.position.x,
        z: node.position.z,
        radius: isTarget ? 0.9 : 0.6,
        verb: `puzzle.verb.${this.run.kind}.${role}`,
        label: `puzzle.${p.id}`,
        enabled: node.isEnabled(),
      });
    }
    return out;
  }

  /** Mirrors ease to their angle; the carried bubble or pompom floats above the player. */
  update(dt: number, player: { x: number; y: number; z: number }): void {
    if ('mirrors' in this.run.puzzle) {
      for (const m of this.run.puzzle.mirrors) {
        const node = this.nodes.get(m.model);
        if (!node) continue;
        const goal = this.mirrorYaw(m.model);
        node.rotation.y += (goal - node.rotation.y) * Math.min(1, dt * TURN_SPEED);
        const beam = this.beams.get(m.model);
        if (!beam) continue;
        // From the mirror to its receiver when it faces it; a short ray along the mirror otherwise.
        const from = { x: node.position.x, y: node.position.y + 0.75, z: node.position.z };
        const receiver = this.nodes.get(m.receiver);
        const lit = this.run.aligned(m.model) && Math.abs(goal - node.rotation.y) < 0.12 && receiver;
        const to = lit
          ? { x: receiver.position.x, y: receiver.position.y + 0.6, z: receiver.position.z }
          : { x: from.x + Math.sin(node.rotation.y) * 1.6, y: from.y + 0.5, z: from.z + Math.cos(node.rotation.y) * 1.6 };
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const dz = to.z - from.z;
        const len = Math.hypot(dx, dy, dz) || 1;
        beam.position.set((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
        beam.scaling.set(lit ? 1.6 : 1, lit ? 1.6 : 1, len);
        beam.rotation.set(-Math.asin(dy / len), Math.atan2(dx, dz), 0);
        beam.visibility = lit ? 1 : 0.55;
      }
    }
    if (this.carried?.isEnabled()) {
      this.bob += dt * 3;
      this.carried.position.set(player.x, player.y + 1.6 + Math.sin(this.bob) * 0.08, player.z);
      this.carried.rotation.y += dt;
    }
  }

  dispose(): void {
    this.carried?.dispose(false, false);
    this.carried = null;
    for (const b of this.beams.values()) b.dispose();
    this.beams.clear();
    this.beamMaterial?.dispose();
    // Props belong to the planet scene; restore what the puzzle hid.
    for (const n of this.nodes.values()) n.setEnabled(true);
    this.nodes.clear();
  }
}

const css = `
.lb-gears .lw-panel{max-width:min(92vw,520px)}
.lb-gears .hint{font:600 calc(15px*var(--lw-scale)) system-ui,sans-serif;color:#123c61;margin:4px 0 10px}
.lb-gears .row{display:flex;gap:10px;justify-content:center;margin:10px 0}
.lb-gears .row .lw-btn{min-width:84px;min-height:84px;font-size:calc(40px*var(--lw-scale));line-height:1}
.lb-gears .row .lw-btn[aria-pressed=true]{outline:4px solid #f5b82e}
.lb-gears .row .lw-btn.done{opacity:.35}
`;
let styled = false;
/** Filled washers and their outlines, by slot name (pictures, for children who do not read yet). */
const SHAPES: Record<string, [string, string]> = {
  round: ['●', '○'],
  oval: ['⬬', '⬭'],
  hexagonal: ['⬢', '⬡'],
};

/** Ferraille's outline panel: tap a washer, then its outline (D21). */
export class GearPanel extends Modal {
  private world: PuzzleWorld | null = null;
  private picked: number | null = null;
  onOutcome: (o: Outcome) => void = () => undefined;
  /** Outline order on screen (a fixed shuffle, so it is a matching game). */
  private order: number[] = [];

  constructor(host: HTMLElement, ui: Interface, manifest: ManifestIndex, input: InputManager) {
    super(host, ui, manifest, input, 'lb-gears');
    if (!styled) {
      styled = true;
      const s = document.createElement('style');
      s.textContent = css;
      document.head.append(s);
    }
  }

  open(world: PuzzleWorld): void {
    this.world = world;
    this.picked = null;
    const n = this.slots.length;
    this.order = [...Array(n).keys()].map((i) => (i + 1) % n);
    this.render();
    this.show();
  }

  private get slots(): string[] {
    const p = this.world?.run.puzzle;
    return p && !('mirrors' in p) ? (p.slots ?? []) : [];
  }

  private render(): void {
    const w = this.world;
    if (!w) return;
    this.panel.replaceChildren();
    this.header(`puzzle.${w.run.puzzle.id}`);
    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.textContent = t('puzzle.assemble.panel');
    const washers = document.createElement('div');
    washers.className = 'row';
    this.slots.forEach((shape, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `lw-btn${w.run.placed(i) ? ' done' : ''}`;
      b.dataset.washer = String(i);
      b.disabled = w.run.placed(i);
      b.setAttribute('aria-pressed', String(this.picked === i));
      b.setAttribute('aria-label', t(`puzzle.shape.${shape}`));
      b.textContent = SHAPES[shape]?.[0] ?? '◆';
      b.addEventListener('click', () => {
        this.picked = i;
        this.render();
      });
      washers.append(b);
    });
    const outlines = document.createElement('div');
    outlines.className = 'row';
    for (const i of this.order) {
      const shape = this.slots[i]!;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `lw-btn${w.run.placed(i) ? ' done' : ''}`;
      b.dataset.slot = String(i);
      b.setAttribute('aria-label', t(`puzzle.shape.${shape}`));
      b.textContent = w.run.placed(i) ? (SHAPES[shape]?.[0] ?? '◆') : (SHAPES[shape]?.[1] ?? '◇');
      b.disabled = w.run.placed(i) || this.picked === null;
      b.addEventListener('click', () => {
        if (this.picked === null) return;
        const out = w.place(this.picked, i);
        this.picked = null;
        this.onOutcome(out);
        if (out === 'solved') this.close();
        else this.render();
      });
      outlines.append(b);
    }
    this.panel.append(hint, washers, outlines);
  }
}
