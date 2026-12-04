import type { Npc } from '../../data/schemas';
import type { Inventory } from '../items/inventory';
import type { Friendship } from './friendship';
import type { QuestLog } from './quests';

export type ChoiceId = 'give' | 'gift' | 'bye';
export interface Line {
  /** i18n key, or null when `text` is a literal (pipeline dialogue). */
  key: string | null;
  text?: string;
  params?: Record<string, string | number>;
}
export interface Screen {
  lines: Line[];
  choices: Array<{ id: ChoiceId; key: string; params?: Record<string, string | number>; quest?: string }>;
}

export interface TalkContext {
  friendship: Friendship;
  quests: QuestLog;
  inventory: Inventory;
  /** Park rides repaired so far (repair quests). */
  ridesRepaired?: number;
  /** Display name of an NPC id (message quests). */
  nameOf?: (npc: string) => string;
  /** A literal first line (encounter dialogue, quest introduction). */
  opening?: string;
  /** i18n key of a small-talk line that replaces the plain greeting. */
  chatter?: string | null;
}

/**
 * What an NPC says when the player talks to them, from the friendship level and quest state.
 * Item names are passed as `item.<id>` keys so the UI translates them.
 */
export function conversation(npc: Npc, ctx: TalkContext): Screen {
  const lines: Line[] = [];
  if (ctx.opening) lines.push({ key: null, text: ctx.opening });
  else lines.push({ key: ctx.chatter ?? `talk.hello.${ctx.friendship.level(npc.id)}` });
  const choices: Screen['choices'] = [];
  const qctx = { inventory: ctx.inventory, ridesRepaired: ctx.ridesRepaired ?? 0 };
  for (const q of ctx.quests.forNpc(npc.id)) {
    const { have, need } = ctx.quests.progress(q.id, qctx);
    const ready = have >= need;
    if (q.kind === 'meet') {
      const name = ctx.nameOf?.(q.target ?? '') ?? q.target ?? '';
      lines.push({ key: ready ? 'talk.meetReady' : 'talk.meetProgress', params: { name } });
      if (ready) choices.push({ id: 'give', key: 'choice.done', quest: q.id });
    } else if (q.kind === 'repair') {
      lines.push({ key: ready ? 'talk.repairReady' : 'talk.repairProgress', params: { count: need - have } });
      if (ready) choices.push({ id: 'give', key: 'choice.done', quest: q.id });
    } else if (ready) {
      lines.push({ key: 'talk.questReady', params: { count: need, item: `item.${q.item}` } });
      choices.push({ id: 'give', key: 'choice.give', params: { count: need, item: `item.${q.item}` }, quest: q.id });
    } else {
      lines.push({ key: 'talk.questProgress', params: { count: need - have, item: `item.${q.item}` } });
    }
  }
  choices.push({ id: 'gift', key: 'choice.gift' }, { id: 'bye', key: 'choice.bye' });
  return { lines, choices };
}
