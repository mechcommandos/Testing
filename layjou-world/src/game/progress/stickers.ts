/**
 * Sticker book (0.19): one sticker per thing discovered. Nothing is stored: the book is read from
 * what the save already knows (album, friendship, quests, repaired rides, islands visited).
 */
export type StickerGroup = 'fish' | 'bugs' | 'dishes' | 'friends' | 'places' | 'rides' | 'stories';

export interface StickerDef {
  id: string;
  group: StickerGroup;
  /** Manifest icon id, or null when the sticker is drawn with `emoji`. */
  icon: string | null;
  emoji?: string;
  /** i18n key of the name, with its parameters. */
  label: string;
  params?: Record<string, string>;
}

export interface StickerSources {
  fish: ReadonlyArray<{ id: string; icon: string }>;
  bugs: ReadonlyArray<{ id: string; icon: string }>;
  dishes: ReadonlyArray<{ id: string; icon: string }>;
  npcs: ReadonlyArray<{ id: string; icon: string; name: string }>;
  zones: readonly string[];
  rides: ReadonlyArray<{ id: string; icon: string }>;
  quests: ReadonlyArray<{ id: string; giver: string }>;
}

export interface StickerFacts {
  fish: readonly string[];
  bugs: readonly string[];
  dishes: readonly string[];
  friendLevel: (npc: string) => number;
  visited: readonly string[];
  rides: readonly string[];
  questsDone: readonly string[];
}

export const ZONE_EMOJI: Record<string, string> = { beach: '🏖️', forest: '🌳', mountain: '⛰️', park: '🎡' };
/** Friendship level (0–4) that earns the "friend" and the "best friend" stickers. */
export const FRIEND_LEVEL = 2;
export const BEST_FRIEND_LEVEL = 4;

export function stickerBook(s: StickerSources): StickerDef[] {
  const item = (group: StickerGroup, prefix: string) => (x: { id: string; icon: string }): StickerDef => ({ id: `${prefix}:${x.id}`, group, icon: x.icon, label: `item.${x.id}` });
  return [
    ...s.fish.map(item('fish', 'fish')),
    ...s.bugs.map(item('bugs', 'bug')),
    ...s.dishes.map(item('dishes', 'dish')),
    ...s.npcs.map((n): StickerDef => ({ id: `friend:${n.id}`, group: 'friends', icon: n.icon, label: 'sticker.friend', params: { name: n.name } })),
    ...s.npcs.map((n): StickerDef => ({ id: `best:${n.id}`, group: 'friends', icon: n.icon, emoji: '💛', label: 'sticker.best', params: { name: n.name } })),
    ...s.zones.map((z): StickerDef => ({ id: `place:${z}`, group: 'places', icon: null, emoji: ZONE_EMOJI[z] ?? '🏝️', label: `zoneName.${z}` })),
    ...s.rides.map((r): StickerDef => ({ id: `ride:${r.id}`, group: 'rides', icon: r.icon, label: `ride.${r.id}` })),
    ...s.npcs.filter((n) => s.quests.some((q) => q.giver === n.id)).map((n): StickerDef => ({ id: `story:${n.id}`, group: 'stories', icon: n.icon, emoji: '⭐', label: 'sticker.story', params: { name: n.name } })),
  ];
}

/** Ids of the stickers earned so far. */
export function earnedStickers(s: StickerSources, f: StickerFacts): Set<string> {
  const out = new Set<string>();
  for (const id of f.fish) out.add(`fish:${id}`);
  for (const id of f.bugs) out.add(`bug:${id}`);
  for (const id of f.dishes) out.add(`dish:${id}`);
  for (const n of s.npcs) {
    const lvl = f.friendLevel(n.id);
    if (lvl >= FRIEND_LEVEL) out.add(`friend:${n.id}`);
    if (lvl >= BEST_FRIEND_LEVEL) out.add(`best:${n.id}`);
    const chain = s.quests.filter((q) => q.giver === n.id);
    if (chain.length && chain.every((q) => f.questsDone.includes(q.id))) out.add(`story:${n.id}`);
  }
  for (const z of f.visited) out.add(`place:${z}`);
  for (const r of f.rides) out.add(`ride:${r}`);
  // Only stickers that exist in the book count (an old save may know things that were removed).
  const known = new Set(stickerBook(s).map((d) => d.id));
  return new Set([...out].filter((id) => known.has(id)));
}
