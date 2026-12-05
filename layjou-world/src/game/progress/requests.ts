/**
 * Requests of the day (1.2): every morning a few friends would like something. They are drawn from
 * the day number, so they are the same all day, different tomorrow, and nothing has to be written
 * for them: the game never runs out of small things to do.
 *
 * What was handed in is remembered with the daily marks of the save (`daily:req:<npc>:<day>`).
 */
export interface RequestRules {
  /** How many friends ask for something each day. */
  perDay: number;
  /** Things a friend may want (all of them can be found again every day). */
  wants: ReadonlyArray<{ item: string; count: number }>;
  /** What a friend gives back, one of these. */
  rewards: readonly string[];
}

export interface DailyRequest {
  npc: string;
  item: string;
  count: number;
  reward: string;
}

function hash(a: number, b: number): number {
  let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b | 0) + 0x7f4a7c15, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Fisher–Yates with the day as the seed: the same order all day. */
function shuffled<T>(list: readonly T[], day: number, salt: number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(hash(day * 31 + salt, i) * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Today's requests: different friends, different things. */
export function dailyRequests(day: number, npcs: readonly string[], rules: RequestRules): DailyRequest[] {
  if (!rules.wants.length || !rules.rewards.length) return [];
  const who = shuffled(npcs, day, 1).slice(0, Math.min(rules.perDay, npcs.length, rules.wants.length));
  const wants = shuffled(rules.wants, day, 2);
  const rewards = shuffled(rules.rewards, day, 3);
  return who.map((npc, i) => ({ npc, item: wants[i]!.item, count: wants[i]!.count, reward: rewards[i % rewards.length]! }));
}

export const requestKey = (npc: string) => `req:${npc}`;

/** Milestones of helpfulness: how many requests earn each "helper" sticker. */
export const HELPER_STEPS = [1, 5, 15, 30] as const;
