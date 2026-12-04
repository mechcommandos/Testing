import type { Quest } from '../../data/schemas';
import type { Inventory } from '../items/inventory';

export type QuestStatus = 'unknown' | 'active' | 'ready' | 'done';

/** Plain JSON, saved as-is (step 8). */
export interface QuestState {
  active: string[];
  done: string[];
  /** Encounter events already played (zone triggers fire once). */
  seen: string[];
}

/** Delivery quests from quests.json: bring `quantity` × `item` to the giver, get `reward`. */
export class QuestLog {
  readonly state: QuestState;
  private readonly quests: Map<string, Quest>;

  constructor(quests: readonly Quest[], state?: QuestState) {
    this.quests = new Map(quests.map((q) => [q.id, q]));
    this.state = state ?? { active: [], done: [], seen: [] };
  }

  get(id: string): Quest {
    const q = this.quests.get(id);
    if (!q) throw new Error(`Unknown quest ${id}`);
    return q;
  }

  /** Starts a quest; false if it is already active or done. */
  start(id: string): boolean {
    this.get(id);
    if (this.state.active.includes(id) || this.state.done.includes(id)) return false;
    this.state.active.push(id);
    return true;
  }

  status(id: string, inv: Inventory): QuestStatus {
    if (this.state.done.includes(id)) return 'done';
    if (!this.state.active.includes(id)) return 'unknown';
    const q = this.get(id);
    return inv.has(q.item, q.quantity) ? 'ready' : 'active';
  }

  /** Active or ready quests given by an NPC. */
  forNpc(npc: string): Quest[] {
    return this.state.active.map((id) => this.get(id)).filter((q) => q.giver === npc);
  }

  /** Hands the items in and gives the reward, atomically (fails if the reward would not fit). */
  complete(id: string, inv: Inventory): boolean {
    const q = this.get(id);
    if (this.status(id, inv) !== 'ready') return false;
    inv.remove(q.item, q.quantity);
    if (!inv.add(q.reward, 1)) {
      inv.add(q.item, q.quantity);
      return false;
    }
    this.state.active = this.state.active.filter((a) => a !== id);
    this.state.done.push(id);
    return true;
  }

  markSeen(event: string): boolean {
    if (this.state.seen.includes(event)) return false;
    this.state.seen.push(event);
    return true;
  }
}
