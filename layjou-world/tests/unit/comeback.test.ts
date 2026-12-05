import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data';
import { dailyDone, festivalId, friendGiftsDue, isFestival, markDaily, surpriseSpot } from '../../src/game/progress/daily';
import { earnedStickers, stickerBook, type StickerSources } from '../../src/game/progress/stickers';

const data = loadGameData();
const sources: StickerSources = {
  fish: data.fish.map((f) => ({ id: f.id, icon: 'icon.x' })),
  bugs: data.bugs.map((b) => ({ id: b.id, icon: 'icon.x' })),
  dishes: [{ id: 'tomato-soup', icon: 'icon.x' }],
  npcs: data.npcs.map((n) => ({ id: n.id, icon: n.icon, name: n.name })),
  zones: data.gameplay.travel.order,
  rides: data.parkRestoration.map((r) => ({ id: r.id, icon: r.restored.icon })),
  quests: data.quests,
};
const nothing = { fish: [], bugs: [], dishes: [], friendLevel: () => 0, visited: [], rides: [], questsDone: [] };

describe('0.19: sticker book', () => {
  it('has one sticker per fish, butterfly, friend, island, ride and story, with unique ids', () => {
    const book = stickerBook(sources);
    expect(new Set(book.map((d) => d.id)).size).toBe(book.length);
    expect(book.length).toBe(6 + 4 + 1 + 5 * 3 + 5 + 7); // five islands since the festival island (1.4)
    expect(book.every((d) => d.icon || d.emoji)).toBe(true);
  });

  it('starts empty and fills from what the save knows', () => {
    expect(earnedStickers(sources, nothing).size).toBe(0);
    const got = earnedStickers(sources, {
      ...nothing,
      fish: ['ribbon-fin', 'not-a-fish'],
      visited: ['beach'],
      rides: ['wheel'],
      friendLevel: (n) => (n === 'melo' ? 4 : n === 'nuvin' ? 2 : 1),
      questsDone: data.quests.filter((q) => q.giver === 'melo').map((q) => q.id),
    });
    expect([...got].sort()).toEqual(['best:melo', 'fish:ribbon-fin', 'friend:melo', 'friend:nuvin', 'place:beach', 'ride:wheel', 'story:melo']);
  });

  it('a story sticker needs the whole chain of that friend', () => {
    const chain = data.quests.filter((q) => q.giver === 'pibou').map((q) => q.id);
    expect(chain.length).toBe(5);
    expect(earnedStickers(sources, { ...nothing, questsDone: chain.slice(0, 4) }).has('story:pibou')).toBe(false);
  });
});

describe('0.19: reasons to come back', () => {
  it('the first day of each season is a festival, named by season and year', () => {
    expect([1, 2, 3, 4, 7, 10, 13].map((d) => isFestival(d, 3))).toEqual([true, false, false, true, true, true, true]);
    expect(festivalId(1, 3)).toBe('spring:0');
    expect(festivalId(4, 3)).toBe('summer:0');
    expect(festivalId(13, 3)).toBe('spring:1');
    expect(festivalId(5, 3)).toBeNull();
  });

  it('daily marks: done today, free again tomorrow, old marks dropped', () => {
    const seen = ['first-tide'];
    markDaily(seen, 'surprise:beach', 3);
    expect(dailyDone(seen, 'surprise:beach', 3)).toBe(true);
    expect(dailyDone(seen, 'surprise:beach', 4)).toBe(false);
    expect(dailyDone(seen, 'surprise:park', 3)).toBe(false);
    markDaily(seen, 'surprise:beach', 4);
    expect(seen).toEqual(['first-tide', 'daily:surprise:beach:4']);
  });

  it('the surprise waits in the same place all day and moves the next day', () => {
    const ok = (x: number, z: number) => Math.abs(x) < 30 && Math.abs(z) < 30;
    const a = surpriseSpot(5, 42, { x: 0, z: 0 }, ok)!;
    expect(surpriseSpot(5, 42, { x: 0, z: 0 }, ok)).toEqual(a);
    const b = surpriseSpot(6, 42, { x: 0, z: 0 }, ok)!;
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.5);
    const d = Math.hypot(a.x, a.z);
    expect(d).toBeGreaterThanOrEqual(5);
    expect(d).toBeLessThanOrEqual(18);
    expect(surpriseSpot(5, 42, { x: 0, z: 0 }, () => false)).toBeNull();
  });

  it('friends give one present per level reached, once', () => {
    const gifts = data.story.friendGifts.melo!;
    expect(gifts.length).toBe(4);
    expect(friendGiftsDue(0, gifts, () => false)).toEqual([]);
    expect(friendGiftsDue(2, gifts, (l) => l === 1)).toEqual([{ level: 2, item: gifts[1] }]);
    expect(friendGiftsDue(4, gifts, () => false).length).toBe(4);
  });

  it('every friend has presents, every season a treat', () => {
    for (const n of data.npcs) expect(data.story.friendGifts[n.id]?.length, n.id).toBe(4);
    expect(Object.keys(data.story.festivals).sort()).toEqual(['autumn', 'spring', 'summer', 'winter']);
  });
});
