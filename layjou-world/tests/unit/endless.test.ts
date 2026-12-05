import { describe, expect, it } from 'vitest';
import { HELPER_STEPS, dailyRequests, requestKey, type RequestRules } from '../../src/game/progress/requests';
import { STONE_RATES, padUnder, stepOn, stoneArc } from '../../src/game/toys/pads';
import { MAX_PHOTOS, PhotoStore, addPhoto, removePhoto, type Photo } from '../../src/game/photo/photos';
import { PHOTO_SIZE, photoCrop } from '../../src/ui/photoUi';
import { STICKER_PAGES, earnedStickers, stickerBook, type StickerSources } from '../../src/game/progress/stickers';
import { loadGameData } from '../../src/data';

const npcs = ['melo', 'sivelle', 'nuvin', 'orlune', 'pibou'];
const rules: RequestRules = {
  perDay: 3,
  wants: [{ item: 'shell', count: 2 }, { item: 'apple', count: 1 }, { item: 'pear', count: 1 }, { item: 'pebbles', count: 2 }],
  rewards: ['sweet-bun', 'oat-cookie'],
};

describe('requests of the day', () => {
  it('are the same all day and change with the day', () => {
    expect(dailyRequests(4, npcs, rules)).toEqual(dailyRequests(4, npcs, rules));
    const days = new Set(Array.from({ length: 12 }, (_, d) => JSON.stringify(dailyRequests(d + 1, npcs, rules))));
    expect(days.size).toBeGreaterThan(6);
  });

  it('ask different friends for different things, with a known reward', () => {
    for (let day = 1; day <= 40; day++) {
      const list = dailyRequests(day, npcs, rules);
      expect(list).toHaveLength(3);
      expect(new Set(list.map((r) => r.npc)).size).toBe(3);
      expect(new Set(list.map((r) => r.item)).size).toBe(3);
      for (const r of list) {
        expect(npcs).toContain(r.npc);
        expect(rules.wants).toContainEqual({ item: r.item, count: r.count });
        expect(rules.rewards).toContain(r.reward);
      }
    }
  });

  it('every friend gets a turn over time', () => {
    const asked = new Set<string>();
    for (let day = 1; day <= 30; day++) for (const r of dailyRequests(day, npcs, rules)) asked.add(r.npc);
    expect(asked.size).toBe(npcs.length);
  });

  it('never asks more than there are friends or things', () => {
    expect(dailyRequests(1, ['melo'], rules)).toHaveLength(1);
    expect(dailyRequests(1, npcs, { ...rules, wants: [] })).toEqual([]);
    expect(requestKey('melo')).toBe('req:melo');
  });

  it('the game data only asks for and gives things that exist', () => {
    const data = loadGameData();
    const items = new Set(data.items.map((i) => i.id));
    for (const w of data.story.requests.wants) expect(items.has(w.item), w.item).toBe(true);
    for (const r of data.story.requests.rewards) expect(items.has(r), r).toBe(true);
    expect(data.story.requests.wants.length).toBeGreaterThanOrEqual(data.story.requests.perDay);
  });
});

describe('singing stones and mushroom', () => {
  const pads = [{ x: 0, z: 0, radius: 0.5 }, { x: 2, z: 0, radius: 0.5 }];

  it('a pad counts only with the feet on the ground', () => {
    expect(padUnder(pads, { x: 0.2, z: 0.1 }, true)).toBe(0);
    expect(padUnder(pads, { x: 2, z: 0.4 }, true)).toBe(1);
    expect(padUnder(pads, { x: 1, z: 0 }, true)).toBe(-1);
    expect(padUnder(pads, { x: 0, z: 0 }, false)).toBe(-1);
  });

  it('a stone sings when the feet arrive, not while standing', () => {
    let last = -1;
    const played: number[] = [];
    for (const now of [-1, 0, 0, 0, -1, 1, 1, -1, 0]) {
      const r = stepOn(last, now);
      last = r.last;
      if (r.play >= 0) played.push(r.play);
    }
    expect(played).toEqual([0, 1, 0]);
  });

  it('the notes rise and stay in one octave', () => {
    for (let i = 1; i < STONE_RATES.length; i++) expect(STONE_RATES[i]!).toBeGreaterThan(STONE_RATES[i - 1]!);
    expect(STONE_RATES[0]).toBe(1);
    expect(STONE_RATES.at(-1)).toBe(2);
  });

  it('stones are laid one step apart', () => {
    const arc = stoneArc({ x: 3, z: -2 }, 6, 1.5, 0.7);
    expect(arc).toHaveLength(6);
    for (let i = 1; i < arc.length; i++) {
      const d = Math.hypot(arc[i]!.x - arc[i - 1]!.x, arc[i]!.z - arc[i - 1]!.z);
      expect(d).toBeGreaterThan(1.2);
      expect(d).toBeLessThan(1.6);
    }
  });
});

describe('photo album', () => {
  const photo = (n: number): Photo => ({ src: `data:image/jpeg;base64,${n}`, zone: 'beach', day: n });

  it('keeps the newest pictures first and makes room', () => {
    let list: Photo[] = [];
    for (let i = 1; i <= MAX_PHOTOS + 3; i++) list = addPhoto(list, photo(i));
    expect(list).toHaveLength(MAX_PHOTOS);
    expect(list[0]!.day).toBe(MAX_PHOTOS + 3);
    expect(list.at(-1)!.day).toBe(4);
    expect(removePhoto(list, 0)[0]!.day).toBe(MAX_PHOTOS + 2);
  });

  it('is stored next to the save and survives a broken file', async () => {
    const kv = new Map<string, string>();
    const store = async () => ({
      get: async ({ key }: { key: string }) => ({ value: kv.get(key) ?? null }),
      set: async ({ key, value }: { key: string; value: string }) => void kv.set(key, value),
      remove: async ({ key }: { key: string }) => void kv.delete(key),
    });
    const a = new PhotoStore(store, 'photos.1');
    await a.add(photo(1));
    await a.add(photo(2));
    const b = new PhotoStore(store, 'photos.1');
    expect((await b.load()).map((p) => p.day)).toEqual([2, 1]);
    kv.set('photos.1', '{not json');
    expect(await b.load()).toEqual([]);
    kv.set('photos.1', JSON.stringify([{ src: 'http://elsewhere/x.jpg', zone: 'beach', day: 1 }, photo(3)]));
    expect((await b.load()).map((p) => p.day)).toEqual([3]);
  });

  it('crops the game picture to the centre, 4:3', () => {
    const wide = photoCrop(1600, 720);
    expect(wide.h).toBe(720);
    expect(wide.w / wide.h).toBeCloseTo(PHOTO_SIZE.width / PHOTO_SIZE.height);
    expect(wide.x).toBeCloseTo((1600 - wide.w) / 2);
    const tall = photoCrop(600, 900);
    expect(tall.w).toBe(600);
    expect(tall.y).toBeCloseTo((900 - tall.h) / 2);
  });
});

describe('sticker book pages', () => {
  const sources: StickerSources = {
    fish: [{ id: 'goby', icon: 'icon.goby' }],
    bugs: [],
    dishes: [],
    npcs: [{ id: 'melo', icon: 'icon.melo', name: 'LayJou' }],
    zones: ['beach'],
    rides: [],
    quests: [],
    helper: HELPER_STEPS,
    play: [{ id: 'ball', emoji: '⚽' }, { id: 'photo', emoji: '📷' }],
    party: [{ id: 'drinks', emoji: '🥤' }],
  };
  const facts = { fish: [], bugs: [], dishes: [], friendLevel: () => 0, visited: [], rides: [], questsDone: [] };

  it('every sticker belongs to a page', () => {
    const pages = new Set(STICKER_PAGES.map((p) => p.group));
    for (const d of stickerBook(sources)) expect(pages.has(d.group), d.id).toBe(true);
    expect(new Set(STICKER_PAGES.map((p) => p.group)).size).toBe(STICKER_PAGES.length);
  });

  it('helping, playing and partying earn stickers', () => {
    expect([...earnedStickers(sources, facts)]).toEqual([]);
    const got = earnedStickers(sources, { ...facts, helped: 6, did: ['ball', 'unknown'], partyWon: ['drinks'] });
    expect([...got].sort()).toEqual(['helper:1', 'helper:5', 'party:drinks', 'play:ball']);
  });
});
