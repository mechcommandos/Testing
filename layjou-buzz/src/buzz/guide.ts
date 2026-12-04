import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';

/**
 * The guide (D26): what a child who cannot read should do next, shown without words. A bouncing
 * marker floats above the goal, an arrow on the screen edge points to it when it is far or behind,
 * and a hand shows the joystick on the very first steps. The goal comes from the quests.
 */
export type GoalKind = 'npc' | 'pickup' | 'puzzle' | 'hull' | 'console';

export interface Goal {
  kind: GoalKind;
  /** Stable id: the narrator speaks once per goal. */
  id: string;
  x: number;
  z: number;
  /** For the spoken line: the friend's name or the item id. */
  name?: string;
  item?: string;
}

export type QuestState = 'unknown' | 'active' | 'ready' | 'gestures' | 'done';

export interface GuideInput {
  place: 'planet' | 'ship';
  aliens: { id: string; name: string; x: number; z: number; quest: { status: QuestState; item: string; puzzle: string | null } | null }[];
  /** Pickups that can be taken now. */
  pickups: { item: string; x: number; z: number }[];
  /** The planet puzzle when it is not solved: its id and the props to touch next. */
  puzzle: { id: string; targets: { id: string; x: number; z: number }[] } | null;
  hull: { x: number; z: number } | null;
  console: { x: number; z: number } | null;
  /** The ship flies and a planet that was never visited is open. */
  canExplore: boolean;
  player: { x: number; z: number };
}

/** Pure: the next thing to do, or null when the player is free to roam. */
export function guideGoal(g: GuideInput): Goal | null {
  if (g.place === 'ship') return g.canExplore && g.console ? { kind: 'console', id: 'console', ...g.console } : null;
  const near = <T extends { x: number; z: number }>(list: T[]): T | undefined =>
    [...list].sort((a, b) => Math.hypot(a.x - g.player.x, a.z - g.player.z) - Math.hypot(b.x - g.player.x, b.z - g.player.z))[0];
  for (const a of g.aliens) {
    const q = a.quest;
    if (!q || q.status === 'done') continue;
    const npc: Goal = { kind: 'npc', id: `npc:${a.id}:${q.status}`, x: a.x, z: a.z, name: a.name };
    if (q.status === 'unknown' || q.status === 'ready') return npc;
    if (q.status === 'active') {
      const p = near(g.pickups.filter((x) => x.item === q.item));
      if (p) return { kind: 'pickup', id: `pickup:${q.item}`, x: p.x, z: p.z, item: q.item };
      continue;
    }
    // Gestures: the planet puzzle first when the next gesture waits for it.
    const t = q.puzzle && g.puzzle?.id === q.puzzle ? near(g.puzzle.targets) : undefined;
    return t ? { kind: 'puzzle', id: `puzzle:${q.puzzle}`, x: t.x, z: t.z } : npc;
  }
  return g.canExplore && g.hull ? { kind: 'hull', id: 'hull', ...g.hull } : null;
}

/**
 * Pure: where the edge arrow sits and points. `forward` is the camera's view direction on the
 * ground (right-handed scene). Returns unit screen coordinates (x right, y down) and the distance.
 */
export function arrowTo(camera: { x: number; z: number }, forward: { x: number; z: number }, goal: { x: number; z: number }): { x: number; y: number; front: boolean } {
  const fl = Math.hypot(forward.x, forward.z) || 1;
  const fx = forward.x / fl;
  const fz = forward.z / fl;
  const vx = goal.x - camera.x;
  const vz = goal.z - camera.z;
  const side = vx * -fz + vz * fx;
  const ahead = vx * fx + vz * fz;
  const l = Math.hypot(side, ahead) || 1;
  return { x: side / l, y: -ahead / l, front: ahead > 0 && Math.abs(side) < ahead * 0.9 };
}

const MARKER_HEIGHT: Record<GoalKind, number> = { npc: 1.9, pickup: 1.0, puzzle: 1.7, hull: 3.6, console: 1.6 };

const css = `
.lb-guide-arrow{position:absolute;left:50%;top:50%;width:calc(54px*var(--lw-scale,1));height:calc(54px*var(--lw-scale,1));margin:-27px;z-index:6;
  pointer-events:none;filter:drop-shadow(0 3px 0 rgba(29,35,80,.35));transition:opacity .25s}
.lb-guide-arrow svg{width:100%;height:100%;animation:lb-nudge 1s ease-in-out infinite}
@keyframes lb-nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(18%)}}
.lb-hand{position:absolute;left:12vw;bottom:18vh;font-size:calc(64px*var(--lw-scale,1));z-index:9;pointer-events:none;
  filter:drop-shadow(0 4px 0 rgba(29,35,80,.3));animation:lb-hand 1.8s ease-in-out infinite}
.lb-hand::before{content:'';position:absolute;left:-30%;top:-30%;width:160%;height:160%;border-radius:50%;border:5px dashed #ffffffcc}
@keyframes lb-hand{0%,100%{transform:translate(0,0)}25%{transform:translate(34px,-10px)}50%{transform:translate(0,-34px)}75%{transform:translate(-34px,-10px)}}
@media (prefers-reduced-motion: reduce){.lb-hand,.lb-guide-arrow svg{animation:none}}
`;
let styled = false;

export class Guide {
  private readonly marker: Mesh;
  private readonly arrow = document.createElement('div');
  private readonly hand = document.createElement('div');
  private time = 0;
  goal: Goal | null = null;
  /** Hidden while a panel is open, during cinematics and when the guide is switched off. */
  visible = true;

  constructor(scene: Scene, host: HTMLElement, color: string, rim: string) {
    if (!styled) {
      styled = true;
      const s = document.createElement('style');
      s.textContent = css;
      document.head.append(s);
    }
    const material = new StandardMaterial('guide-marker', scene);
    material.diffuseColor = Color3.Black();
    material.specularColor = Color3.Black();
    material.emissiveColor = Color3.FromHexString(color);
    material.disableLighting = true;
    this.marker = CreateCylinder('guide-marker', { height: 0.6, diameterTop: 0.56, diameterBottom: 0.02, tessellation: 4 }, scene);
    this.marker.material = material;
    this.marker.isPickable = false;
    this.marker.setEnabled(false);
    this.arrow.className = 'lb-guide-arrow';
    this.arrow.hidden = true;
    this.arrow.setAttribute('aria-hidden', 'true');
    this.arrow.innerHTML = `<svg viewBox="0 0 48 48"><path d="M8 16h18V6l18 18-18 18V32H8z" fill="${color}" stroke="${rim}" stroke-width="4" stroke-linejoin="round"/></svg>`;
    this.hand.className = 'lb-hand';
    this.hand.hidden = true;
    this.hand.setAttribute('aria-hidden', 'true');
    this.hand.textContent = '👆';
    host.append(this.arrow, this.hand);
  }

  /** The hand over the joystick, for the very first steps on a touch screen. */
  showHand(on: boolean): void {
    this.hand.hidden = !on;
  }

  /** Nothing on screen (travel, cinematics). */
  hide(): void {
    this.marker.setEnabled(false);
    this.arrow.hidden = true;
  }

  get handShown(): boolean {
    return !this.hand.hidden;
  }

  get arrowShown(): boolean {
    return !this.arrow.hidden;
  }

  get markerShown(): boolean {
    return this.marker.isEnabled();
  }

  update(dt: number, goal: Goal | null, groundY: number, camera: { x: number; z: number }, forward: { x: number; z: number }, player: { x: number; z: number }): void {
    this.time += dt;
    this.goal = goal;
    const on = this.visible && !!goal;
    this.marker.setEnabled(on);
    if (!on || !goal) {
      this.arrow.hidden = true;
      return;
    }
    this.marker.position.set(goal.x, groundY + MARKER_HEIGHT[goal.kind] + 0.12 * Math.sin(this.time * 4), goal.z);
    this.marker.rotation.y += dt * 2.2;
    // The arrow only when the goal is far or out of view: near and in front, the marker is enough.
    // It turns around the player (the centre of the screen); "in view" is judged from the camera.
    const a = arrowTo(player, forward, goal);
    const dist = Math.hypot(goal.x - player.x, goal.z - player.z);
    const show = dist > 2.2 && (!arrowTo(camera, forward, goal).front || dist > 9);
    // Far away the marker grows, so that it stays readable.
    this.marker.scaling.setAll(Math.min(2.4, 1 + Math.hypot(goal.x - camera.x, goal.z - camera.z) * 0.07));
    this.arrow.hidden = !show;
    if (show) this.arrow.style.transform = `translate(${(a.x * 36).toFixed(1)}vmin, ${(a.y * 30).toFixed(1)}vmin) rotate(${Math.atan2(a.y, a.x).toFixed(3)}rad)`;
  }

  dispose(): void {
    this.marker.material?.dispose();
    this.marker.dispose();
    this.arrow.remove();
    this.hand.remove();
  }
}
