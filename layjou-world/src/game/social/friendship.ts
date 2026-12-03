import type { Gameplay, Item } from '../../data/schemas';

export type GiftReaction = 'favorite' | 'liked' | 'neutral' | 'already';

/** Plain JSON, saved as-is (step 8). */
export interface FriendshipState {
  points: Record<string, number>;
  lastTalkDay: Record<string, number>;
  lastGiftDay: Record<string, number>;
}

export class Friendship {
  readonly state: FriendshipState;
  private readonly kinds: Map<string, Item['kind']>;

  constructor(
    private readonly s: Gameplay['social'],
    items: readonly Item[],
    private readonly favorites: Record<string, readonly string[]>,
    state?: FriendshipState,
  ) {
    this.state = state ?? { points: {}, lastTalkDay: {}, lastGiftDay: {} };
    this.kinds = new Map(items.map((i) => [i.id, i.kind]));
  }

  points(npc: string): number {
    return this.state.points[npc] ?? 0;
  }

  /** 0..4 from the thresholds in gameplay.json. */
  level(npc: string): number {
    const p = this.points(npc);
    let lvl = 0;
    this.s.levels.forEach((min, i) => {
      if (p >= min) lvl = i;
    });
    return lvl;
  }

  private addPoints(npc: string, n: number): number {
    const before = this.level(npc);
    this.state.points[npc] = this.points(npc) + n;
    return this.level(npc) - before;
  }

  /** First talk of the day gives points; returns the number of levels gained. */
  talk(npc: string, day: number): number {
    if (this.state.lastTalkDay[npc] === day) return 0;
    this.state.lastTalkDay[npc] = day;
    return this.addPoints(npc, this.s.points.talk);
  }

  reactionTo(npc: string, item: string, day: number): GiftReaction {
    if (this.state.lastGiftDay[npc] === day) return 'already';
    if (this.favorites[npc]?.includes(item)) return 'favorite';
    const kind = this.kinds.get(item);
    return kind && this.s.likedKinds.includes(kind) ? 'liked' : 'neutral';
  }

  /** One present per NPC per day. The caller removes the item from the inventory. */
  gift(npc: string, item: string, day: number): { reaction: GiftReaction; levelUp: number } {
    const reaction = this.reactionTo(npc, item, day);
    if (reaction === 'already') return { reaction, levelUp: 0 };
    this.state.lastGiftDay[npc] = day;
    return { reaction, levelUp: this.addPoints(npc, this.s.points[reaction]) };
  }

  questDone(npc: string): number {
    return this.addPoints(npc, this.s.points.quest);
  }
}
