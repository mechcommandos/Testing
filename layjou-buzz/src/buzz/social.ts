import type { BuzzData } from './data';

/** Decision D4: World's 5 friendship levels (0..4) read the bible's 3 dialogue tiers. */
export const DIALOGUE_TIER = [0, 0, 1, 1, 2] as const;

export function dialogueTier(level: number): 0 | 1 | 2 {
  return DIALOGUE_TIER[Math.max(0, Math.min(4, Math.floor(level)))] ?? 0;
}

/** The alien's line for this friendship level: the `n`-th of the 4 lines of its tier (rotates). */
export function alienLine(data: BuzzData, lang: 'fr' | 'en', speaker: string, level: number, n: number): { id: string; text: string } | null {
  const tier = dialogueTier(level);
  const lines = data.dialogues[lang].filter((l) => l.speaker === speaker && l.friendshipLevel === tier);
  if (!lines.length) return null;
  const line = lines[((n % lines.length) + lines.length) % lines.length]!;
  return { id: line.id, text: line.text };
}

/** i18n key of a quest gesture: string steps use their id, object steps (Cristallis) their action. */
export function stepKey(step: BuzzData['quests'][number]['steps'][number]): string {
  return typeof step === 'string' ? `quest.step.${step}` : `quest.step.${step.action}`;
}

export type BuzzQuestStatus = 'unknown' | 'active' | 'ready' | 'gestures' | 'done';

export interface BuzzQuestState {
  active: string[];
  /** Item handed in: how many of the 3 gestures are done. */
  gestures: Record<string, number>;
  done: string[];
}

/**
 * Buzz quests: bring the item to the friend (like World), then do the 3 gestures of the bible
 * with them; the reward comes after the third one. Pure state, saved as-is.
 */
export class BuzzQuestLog {
  readonly state: BuzzQuestState;

  constructor(
    private readonly data: BuzzData,
    state?: BuzzQuestState,
  ) {
    this.state = state ? structuredClone(state) : { active: [], gestures: {}, done: [] };
  }

  get(id: string): BuzzData['quests'][number] {
    const q = this.data.quests.find((x) => x.id === id);
    if (!q) throw new Error(`Unknown quest ${id}`);
    return q;
  }

  /** The quest a friend gives (aliens.json `quest`), if any. */
  questOf(npc: string): string | null {
    return this.data.aliens.find((a) => a.id === npc)?.quest ?? this.data.quests.find((q) => q.giver === npc)?.id ?? null;
  }

  start(id: string): boolean {
    this.get(id);
    if (this.state.active.includes(id) || this.state.done.includes(id) || id in this.state.gestures) return false;
    this.state.active.push(id);
    return true;
  }

  status(id: string, has: (item: string, count: number) => boolean): BuzzQuestStatus {
    if (this.state.done.includes(id)) return 'done';
    if (id in this.state.gestures) return 'gestures';
    if (!this.state.active.includes(id)) return 'unknown';
    const q = this.get(id);
    return has(q.item, q.quantity) ? 'ready' : 'active';
  }

  /** Hands the item in (the caller removes it from the bag): the gestures begin. */
  handIn(id: string): boolean {
    if (!this.state.active.includes(id)) return false;
    this.state.active = this.state.active.filter((a) => a !== id);
    this.state.gestures[id] = 0;
    return true;
  }

  /** Next gesture to do (0..2), or null. */
  nextGesture(id: string): number | null {
    const n = this.state.gestures[id];
    return n === undefined ? null : n;
  }

  /** Does one gesture; returns true when it was the last one (the quest is done). */
  gesture(id: string): boolean {
    const n = this.state.gestures[id];
    if (n === undefined) return false;
    const total = this.get(id).steps.length;
    if (n + 1 < total) {
      this.state.gestures[id] = n + 1;
      return false;
    }
    delete this.state.gestures[id];
    this.state.done.push(id);
    return true;
  }
}

function questsOf(e: BuzzData['events'][number]): string[] {
  return e.quests ?? (e.quest ? [e.quest] : []);
}

/** Repair / restore events (events.json) that happen as soon as their quest(s) are done. */
export function eventsOnQuests(data: BuzzData, doneQuests: readonly string[]): string[] {
  const done = new Set(doneQuests);
  return data.events.filter((e) => e.action !== 'plant' && questsOf(e).length > 0 && questsOf(e).every((q) => done.has(q))).map((e) => e.id);
}

/**
 * The bible's greenhouse: a star-seed planted in the cabin's pot draws the next path on the star map.
 * Returns the plant event of this seed once every quest it needs is done, else null.
 */
export function plantEvent(data: BuzzData, item: string, doneQuests: readonly string[]): string | null {
  const done = new Set(doneQuests);
  const e = data.events.find((x) => x.action === 'plant' && x.item === item);
  return e && questsOf(e).every((q) => done.has(q)) ? e.id : null;
}
