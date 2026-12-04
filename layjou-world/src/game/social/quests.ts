import type { Inventory } from '../items/inventory';

export type QuestStatus = 'unknown' | 'active' | 'ready' | 'done';
export type QuestKind = 'deliver' | 'meet' | 'repair';

/**
 * A quest, from quests.json (pipeline: deliveries started by an encounter) or story.json
 * (hand-kept chains): bring `quantity` × `item` (deliver), go and talk to `target` then come back
 * (meet), or have `quantity` park rides repaired (repair). `after` chains it to a previous quest.
 */
export interface QuestDef {
  id: string;
  giver: string;
  kind?: QuestKind;
  item?: string;
  quantity?: number;
  target?: string;
  reward: string;
  after?: string;
}

/** What the quest rules look at besides the quest state. */
export interface QuestContext {
  inventory: Inventory;
  ridesRepaired: number;
}

/** Plain JSON, saved as-is (step 8). */
export interface QuestState {
  active: string[];
  done: string[];
  /** Encounter events already played (zone triggers fire once), and `met:<quest>` for delivered messages. */
  seen: string[];
}

const context = (c: Inventory | QuestContext): QuestContext => ('inventory' in c ? c : { inventory: c, ridesRepaired: 0 });

export class QuestLog {
  readonly state: QuestState;
  private readonly quests: Map<string, QuestDef>;

  constructor(quests: readonly QuestDef[], state?: QuestState) {
    this.quests = new Map(quests.map((q) => [q.id, q]));
    this.state = state ?? { active: [], done: [], seen: [] };
  }

  get(id: string): QuestDef {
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

  /** How far the quest is: items owned, message delivered (0 or 1), rides repaired. */
  progress(id: string, c: Inventory | QuestContext): { have: number; need: number } {
    const q = this.get(id);
    const ctx = context(c);
    const need = q.kind === 'meet' ? 1 : (q.quantity ?? 1);
    const have = q.kind === 'meet' ? (this.met(id) ? 1 : 0) : q.kind === 'repair' ? ctx.ridesRepaired : q.item ? ctx.inventory.count(q.item) : 0;
    return { have: Math.min(have, need), need };
  }

  status(id: string, c: Inventory | QuestContext): QuestStatus {
    if (this.state.done.includes(id)) return 'done';
    if (!this.state.active.includes(id)) return 'unknown';
    const p = this.progress(id, c);
    return p.have >= p.need ? 'ready' : 'active';
  }

  /** Active or ready quests given by an NPC. */
  forNpc(npc: string): QuestDef[] {
    return this.state.active.map((id) => this.get(id)).filter((q) => q.giver === npc);
  }

  /** The next step of this NPC's chain, when its previous quest is done and none is running. */
  offer(npc: string): QuestDef | null {
    if (this.forNpc(npc).length) return null;
    for (const q of this.quests.values()) {
      if (q.giver !== npc || !q.after) continue;
      if (this.state.done.includes(q.id) || this.state.active.includes(q.id)) continue;
      if (this.state.done.includes(q.after)) return q;
    }
    return null;
  }

  met(id: string): boolean {
    return this.state.seen.includes(`met:${id}`);
  }

  /** Talking to `npc` delivers the messages of the active "meet" quests aimed at them (once each). */
  deliverMessages(npc: string): QuestDef[] {
    const out = this.state.active.map((id) => this.get(id)).filter((q) => q.kind === 'meet' && q.target === npc && !this.met(q.id));
    for (const q of out) this.state.seen.push(`met:${q.id}`);
    return out;
  }

  /** Hands the items in (deliveries) and gives the reward, atomically (fails if the reward would not fit). */
  complete(id: string, c: Inventory | QuestContext): boolean {
    const q = this.get(id);
    const { inventory: inv } = context(c);
    if (this.status(id, c) !== 'ready') return false;
    const handed = (q.kind ?? 'deliver') === 'deliver' && q.item ? { item: q.item, count: q.quantity ?? 1 } : null;
    if (handed) inv.remove(handed.item, handed.count);
    if (!inv.add(q.reward, 1)) {
      if (handed) inv.add(handed.item, handed.count);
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
