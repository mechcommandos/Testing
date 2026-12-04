import type { Gameplay, Item } from '../../data/schemas';

export interface Slot {
  item: string;
  count: number;
}

/** Plain JSON, saved as-is (step 8). */
export interface InventoryState {
  slots: Array<Slot | null>;
  equipped: string | null;
}

/**
 * Slot-based inventory. Stackable items fill existing stacks first, then free slots.
 * Tools and clothes never stack. All operations are all-or-nothing.
 */
export class Inventory {
  readonly state: InventoryState;
  private readonly kinds: Map<string, Item['kind']>;

  constructor(
    private readonly settings: Gameplay['inventory'],
    items: readonly Item[],
    state?: InventoryState,
  ) {
    this.kinds = new Map(items.map((i) => [i.id, i.kind]));
    this.state = state ?? { slots: Array.from({ length: settings.slots }, () => null), equipped: null };
    while (this.state.slots.length < settings.slots) this.state.slots.push(null);
  }

  maxStack(item: string): number {
    const kind = this.kinds.get(item);
    return kind && this.settings.unstackable.includes(kind) ? 1 : this.settings.stackSize;
  }

  count(item: string): number {
    return this.state.slots.reduce((n, s) => n + (s?.item === item ? s.count : 0), 0);
  }

  has(item: string, count = 1): boolean {
    return this.count(item) >= count;
  }

  /** How many of `item` would fit right now. */
  room(item: string): number {
    const max = this.maxStack(item);
    return this.state.slots.reduce((n, s) => n + (s === null ? max : s.item === item ? max - s.count : 0), 0);
  }

  /** Adds `count` items; returns false (and changes nothing) when they do not all fit. */
  add(item: string, count = 1): boolean {
    if (!this.kinds.has(item)) throw new Error(`Unknown item ${item}`);
    if (count <= 0) return true;
    if (this.room(item) < count) return false;
    const max = this.maxStack(item);
    let left = count;
    for (const s of this.state.slots) {
      if (left === 0) break;
      if (s?.item === item && s.count < max) {
        const n = Math.min(left, max - s.count);
        s.count += n;
        left -= n;
      }
    }
    for (let i = 0; i < this.state.slots.length && left > 0; i++) {
      if (this.state.slots[i] === null) {
        const n = Math.min(left, max);
        this.state.slots[i] = { item, count: n };
        left -= n;
      }
    }
    return true;
  }

  /** Removes `count` items (from the last stacks first); false when there are not enough. */
  remove(item: string, count = 1): boolean {
    if (!this.has(item, count)) return false;
    let left = count;
    for (let i = this.state.slots.length - 1; i >= 0 && left > 0; i--) {
      const s = this.state.slots[i];
      if (s?.item !== item) continue;
      const n = Math.min(left, s.count);
      s.count -= n;
      left -= n;
      if (s.count === 0) this.state.slots[i] = null;
    }
    if (this.state.equipped === item && !this.has(item)) this.state.equipped = null;
    return true;
  }

  /** Owned tools in slot order (the hotbar). */
  tools(): string[] {
    const out: string[] = [];
    for (const s of this.state.slots) if (s && this.kinds.get(s.item) === 'tool' && !out.includes(s.item)) out.push(s.item);
    return out;
  }

  equip(item: string | null): boolean {
    if (item !== null && (!this.has(item) || this.kinds.get(item) !== 'tool')) return false;
    this.state.equipped = item;
    return true;
  }

  /** Cycles through owned tools filtered by `usable`, then empty hands. */
  cycleTool(usable: (tool: string) => boolean = () => true): string | null {
    const list = this.tools().filter(usable);
    const i = this.state.equipped ? list.indexOf(this.state.equipped) : -1;
    const next = i + 1 < list.length ? list[i + 1]! : null;
    this.state.equipped = next;
    return next;
  }
}
