import type { Puzzle } from '../data/buzzSchemas';
import type { BuzzData } from './data';

/**
 * Planet puzzles in the world (D21): pure state, no Babylon.
 * - mirrors (Cristallis, tap_to_rotate): each tap turns a mirror a quarter; solved when all face their receiver.
 * - carry (Aquarion, drag_bubble): take a bubble at a pearl, bring it to the bell; three bubbles lift the garden.
 * - assemble (Ferraille, tap_matching_outline): collect the washers, then match each to its outline at the crank.
 * - route (Nebuleuse, hold_to_glide): ride the vanes in order with the pompom; a wrong vane, the updraft brings
 *   you back to the last one (fallRecovery); then hang it on the perch.
 */
export type PuzzleKind = 'mirrors' | 'carry' | 'assemble' | 'route';

/** What a gesture did, for the sound and the hint line (`puzzle.<kind>.<outcome>`). */
export type Outcome = 'turn' | 'match' | 'take' | 'deliver' | 'need' | 'busy' | 'panel' | 'wrong' | 'back' | 'solved' | 'none';

export function puzzleKind(p: Puzzle): PuzzleKind | null {
  if ('mirrors' in p) return 'mirrors';
  if (p.control === 'drag_bubble') return 'carry';
  if (p.control === 'tap_matching_outline') return 'assemble';
  if (p.control === 'hold_to_glide') return 'route';
  return null;
}

/** The puzzle of a planet that is played in the world (Playora's inauguration is the park, D20). */
export function planetPuzzle(data: BuzzData, planetId: string): Puzzle | null {
  const id = data.zones.get(planetId)?.puzzle;
  const p = data.puzzles.find((x) => x.id === id);
  return p && puzzleKind(p) ? p : null;
}

/** The props the player touches, in order: mirrors, or the items then the target. */
export function puzzleProps(p: Puzzle): string[] {
  return 'mirrors' in p ? p.mirrors.map((m) => m.model) : [...p.items, p.target];
}

/** The prop that appears when the puzzle is solved (none for the mirrors: the receivers light up). */
export function puzzleResult(p: Puzzle): string | null {
  return 'mirrors' in p ? null : p.result;
}

const bit = (i: number) => 1 << i;
const all = (n: number) => bit(n) - 1;

/**
 * One puzzle being played. `state` is a small number array (saved as is):
 * mirrors: the quarter turns of each mirror; carry: [pearls used mask, carried pearl + 1];
 * assemble: [collected mask, placed mask]; route: [vanes passed].
 */
export class PuzzleRun {
  readonly kind: PuzzleKind;
  readonly state: number[];
  solved: boolean;

  constructor(
    readonly puzzle: Puzzle,
    state?: readonly number[],
    solved = false,
  ) {
    const kind = puzzleKind(puzzle);
    if (!kind) throw new Error(`Puzzle ${puzzle.id} is not a world puzzle`);
    this.kind = kind;
    this.state = this.fresh();
    if (state && state.length === this.state.length) state.forEach((v, i) => (this.state[i] = v | 0));
    this.solved = solved;
  }

  private fresh(): number[] {
    const p = this.puzzle;
    if ('mirrors' in p) return p.mirrors.map((m) => m.initial);
    return this.kind === 'route' ? [0] : [0, 0];
  }

  private get items(): string[] {
    return 'mirrors' in this.puzzle ? [] : this.puzzle.items;
  }

  /** Whether a prop still answers (used pearls, collected washers and passed vanes are quiet). */
  active(model: string): boolean {
    const p = this.puzzle;
    if ('mirrors' in p) return p.mirrors.some((m) => m.model === model);
    if (this.solved) return false;
    const i = this.items.indexOf(model);
    if (model === p.target) return true;
    if (i < 0) return false;
    if (this.kind === 'carry') return !(this.state[0]! & bit(i)) && this.state[1] === 0;
    if (this.kind === 'assemble') return !(this.state[0]! & bit(i));
    return i >= this.state[0]!;
  }

  /** Mirror angle in quarter turns (0..3). */
  angle(model: string): number {
    const p = this.puzzle;
    if (!('mirrors' in p)) return 0;
    return this.state[p.mirrors.findIndex((m) => m.model === model)] ?? 0;
  }

  /** Whether a mirror faces its receiver. */
  aligned(model: string): boolean {
    const p = this.puzzle;
    if (!('mirrors' in p)) return false;
    const m = p.mirrors.find((x) => x.model === model);
    return !!m && this.angle(model) === m.target;
  }

  /** Touching a prop of the puzzle. */
  touch(model: string): Outcome {
    const p = this.puzzle;
    if ('mirrors' in p) {
      const i = p.mirrors.findIndex((m) => m.model === model);
      if (i < 0) return 'none';
      this.state[i] = (this.state[i]! + 1) % 4;
      if (p.mirrors.every((m, j) => this.state[j] === m.target)) {
        const first = !this.solved;
        this.solved = true;
        return first ? 'solved' : 'match';
      }
      return this.state[i] === p.mirrors[i]!.target ? 'match' : 'turn';
    }
    if (this.solved) return 'none';
    const i = this.items.indexOf(model);
    const n = this.items.length;
    if (this.kind === 'carry') {
      if (model === p.target) {
        const carried = this.state[1]!;
        if (!carried) return 'need';
        this.state[0]! |= bit(carried - 1);
        this.state[1] = 0;
        if (this.state[0] === all(n)) return this.solve();
        return 'deliver';
      }
      if (i < 0 || this.state[0]! & bit(i)) return 'none';
      if (this.state[1]) return 'busy';
      this.state[1] = i + 1;
      return 'take';
    }
    if (this.kind === 'assemble') {
      if (model === p.target) return this.state[0] === all(n) ? 'panel' : 'need';
      if (i < 0 || this.state[0]! & bit(i)) return 'none';
      this.state[0]! |= bit(i);
      return 'take';
    }
    // route
    const passed = this.state[0]!;
    if (model === p.target) return passed === n ? this.solve() : 'need';
    if (i < 0 || i < passed) return 'none';
    if (i > passed) return 'back';
    this.state[0] = passed + 1;
    return 'take';
  }

  /** Ferraille's panel: the item `item` (index) on the outline `slot` (index); the order of `slots` matches the items. */
  place(item: number, slot: number): Outcome {
    if (this.kind !== 'assemble' || this.solved || this.state[0] !== all(this.items.length)) return 'none';
    if (this.state[1]! & bit(item)) return 'none';
    if (item !== slot) return 'wrong';
    this.state[1]! |= bit(item);
    return this.state[1] === all(this.items.length) ? this.solve() : 'match';
  }

  /** Placed items on the panel. */
  placed(item: number): boolean {
    return this.kind === 'assemble' && !!(this.state[1]! & bit(item));
  }

  /** Is a bubble (carry) or the pompom (route) in hand? */
  get carrying(): boolean {
    if (this.solved) return false;
    if (this.kind === 'carry') return this.state[1]! > 0;
    return this.kind === 'route' && this.state[0]! > 0;
  }

  /** Progress shown as a counter: delivered bubbles, collected or placed washers, passed vanes. */
  get progress(): { done: number; total: number } {
    const n = this.kind === 'mirrors' ? (this.puzzle as { mirrors: unknown[] }).mirrors.length : this.items.length;
    if (this.solved) return { done: n, total: n };
    const count = (mask: number) => [...Array(n).keys()].filter((i) => mask & bit(i)).length;
    if (this.kind === 'mirrors') return { done: this.puzzleMirrors().filter((m) => this.aligned(m)).length, total: n };
    if (this.kind === 'route') return { done: this.state[0]!, total: n };
    return { done: count(this.kind === 'assemble' && this.state[0] === all(n) ? this.state[1]! : this.state[0]!), total: n };
  }

  private puzzleMirrors(): string[] {
    const p = this.puzzle;
    return 'mirrors' in p ? p.mirrors.map((m) => m.model) : [];
  }

  private solve(): Outcome {
    this.solved = true;
    return 'solved';
  }
}

/** Pure (D26): the props to touch next, for the guide: mirrors not yet aligned, the bell while a bubble is carried... */
export function nextProps(run: PuzzleRun): string[] {
  const p = run.puzzle;
  if (run.solved) return [];
  if ('mirrors' in p) return p.mirrors.filter((m) => !run.aligned(m.model)).map((m) => m.model);
  const items = p.items.filter((m) => run.active(m));
  if (run.kind === 'carry') return run.carrying ? [p.target] : items;
  if (run.kind === 'route') return items.length ? [items[0]!] : [p.target];
  return items.length ? items : [p.target];
}

/**
 * Pure (D21): the puzzle a quest gesture waits for. Cristallis names it on its `align` step; the other planets
 * attach the puzzle to the quest, and its middle gesture (catch_bubbles, assemble_hub, open_wings) is the puzzle's.
 */
export function gesturePuzzle(quest: BuzzData['quests'][number], step: number): string | null {
  const s = quest.steps[step];
  if (s && typeof s === 'object' && s.puzzle) return s.puzzle;
  if (quest.puzzle && quest.steps.length >= 3 && step === Math.floor(quest.steps.length / 2)) return quest.puzzle;
  return null;
}

/** Saved puzzles: solved ids and the state of those in progress. */
export interface PuzzleSave {
  solved: string[];
  progress: Record<string, number[]>;
}
