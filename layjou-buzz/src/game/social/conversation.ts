import type { Npc } from '../../data/schemas';
import type { Inventory } from '../items/inventory';
import type { Friendship } from './friendship';
import type { QuestLog } from './quests';

export type ChoiceId = 'give' | 'gift' | 'bye' | 'gesture';
export interface Line {
  /** i18n key, or null when `text` is a literal (pipeline dialogue). */
  key: string | null;
  text?: string;
  params?: Record<string, string | number>;
}
export interface Screen {
  lines: Line[];
  choices: Array<{ id: ChoiceId; key: string; params?: Record<string, string | number>; quest?: string }>;
  /** The item the friend asks for, shown as a picture for children who do not read yet. */
  want?: { item: string; count: number; have: number };
}

/**
 * What an NPC says when the player talks to them, from the friendship level and quest state.
 * Item names are passed as `item.<id>` keys so the UI translates them.
 */
export function conversation(npc: Npc, ctx: { friendship: Friendship; quests: QuestLog; inventory: Inventory; opening?: string }): Screen {
  const lines: Line[] = [];
  if (ctx.opening) lines.push({ key: null, text: ctx.opening });
  else lines.push({ key: `talk.hello.${ctx.friendship.level(npc.id)}` });
  const choices: Screen['choices'] = [];
  for (const q of ctx.quests.forNpc(npc.id)) {
    const have = ctx.inventory.count(q.item);
    if (have >= q.quantity) {
      lines.push({ key: 'talk.questReady', params: { count: q.quantity, item: `item.${q.item}` } });
      choices.push({ id: 'give', key: 'choice.give', params: { count: q.quantity, item: `item.${q.item}` }, quest: q.id });
    } else {
      lines.push({ key: 'talk.questProgress', params: { count: q.quantity - have, item: `item.${q.item}` } });
    }
  }
  choices.push({ id: 'gift', key: 'choice.gift' }, { id: 'bye', key: 'choice.bye' });
  return { lines, choices };
}
