import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { eligibleChatter, pickChatter } from '../../src/game/social/chatter';
import { speciesHere } from '../../src/game/world/habitats';
import { pickPrize, ridePose, type RideDef } from '../../src/game/world/rides';
import { SEASONS } from '../../src/game/world/seasons';
import { QuestLog } from '../../src/game/social/quests';
import { conversation } from '../../src/game/social/conversation';
import { Friendship } from '../../src/game/social/friendship';
import { Inventory } from '../../src/game/items/inventory';
import fr from '../../src/i18n/ui.fr.json';
import en from '../../src/i18n/ui.en.json';

const data = loadGameData();
const inv = () => new Inventory(data.gameplay.inventory, data.items);

describe('story content (0.18)', () => {
  it('has 25 quests: one chain of five per friend, each step after the previous one', () => {
    expect(data.quests).toHaveLength(25);
    for (const npc of data.npcs) {
      const mine = data.quests.filter((q) => q.giver === npc.id);
      expect(mine).toHaveLength(5);
      const roots = mine.filter((q) => !q.after);
      expect(roots).toHaveLength(1);
      // Walk the chain from the root: every quest is reached exactly once.
      const seen = new Set<string>();
      let cur = roots[0];
      while (cur) {
        seen.add(cur.id);
        const id: string = cur.id;
        cur = mine.find((q) => q.after === id);
      }
      expect(seen.size).toBe(5);
    }
  });

  it('every quest and chatter line has its texts in both languages', () => {
    for (const table of [fr, en] as Array<Record<string, string>>) {
      for (const q of data.quests) {
        expect(table[`quest.${q.id}`], q.id).toBeTruthy();
        if (q.after) expect(table[`questIntro.${q.id}`], q.id).toBeTruthy();
      }
      for (const lines of Object.values(data.story.chatter)) for (const l of lines) expect(table[l.key], l.key).toBeTruthy();
    }
    for (const npc of data.npcs) expect(data.story.chatter[npc.id]!.length).toBeGreaterThanOrEqual(8);
  });

  it('every dish can be cooked: 20 recipes on the saucepan and the oven', () => {
    const cooked = new Set(data.gameplay.cooking.stations.flatMap((s) => data.gameplay.stations[s]!.recipes).map((r) => data.recipes.find((x) => x.id === r)!.result));
    expect(cooked.size).toBe(20);
    for (const dish of ['milk-roll', 'apple-tart', 'rice-cake', 'tomato-soup']) expect(cooked.has(dish)).toBe(true);
    // No two recipes of a station ask for the same ingredients.
    for (const s of data.gameplay.cooking.stations) {
      const keys = data.gameplay.stations[s]!.recipes.map((r) => JSON.stringify(data.recipes.find((x) => x.id === r)!.inputs));
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});

describe('quest chains', () => {
  it('the next step is offered once the previous one is done, one at a time', () => {
    const log = new QuestLog(data.quests);
    expect(log.offer('melo')).toBeNull();
    log.start('first-tide');
    expect(log.offer('melo')).toBeNull();
    const bag = inv();
    bag.add('shell', 3);
    expect(log.complete('first-tide', bag)).toBe(true);
    expect(log.offer('melo')?.id).toBe('melo-pebbles');
    log.start('melo-pebbles');
    expect(log.offer('melo')).toBeNull();
  });

  it('a message quest: talk to the other friend, then come back', () => {
    const log = new QuestLog(data.quests, { active: ['melo-message'], done: ['first-tide', 'melo-pebbles', 'melo-fish'], seen: [] });
    const ctx = { inventory: inv(), ridesRepaired: 0 };
    expect(log.status('melo-message', ctx)).toBe('active');
    expect(log.deliverMessages('pibou')).toEqual([]);
    expect(log.deliverMessages('nuvin').map((q) => q.id)).toEqual(['melo-message']);
    expect(log.deliverMessages('nuvin')).toEqual([]);
    expect(log.status('melo-message', ctx)).toBe('ready');
    expect(log.complete('melo-message', ctx)).toBe(true);
    expect(ctx.inventory.count('starfish')).toBe(1);
    expect(log.offer('melo')?.id).toBe('melo-lantern');
  });

  it('a repair quest counts the rides', () => {
    const log = new QuestLog(data.quests, { active: ['pibou-rides'], done: [], seen: [] });
    const bag = inv();
    expect(log.progress('pibou-rides', { inventory: bag, ridesRepaired: 2 })).toEqual({ have: 2, need: 3 });
    expect(log.status('pibou-rides', { inventory: bag, ridesRepaired: 2 })).toBe('active');
    expect(log.status('pibou-rides', { inventory: bag, ridesRepaired: 5 })).toBe('ready');
  });

  it('the conversation shows the right line and choice for each kind', () => {
    const friendship = new Friendship(data.gameplay.social, data.items, {});
    const quests = new QuestLog(data.quests, { active: ['melo-message'], done: [], seen: ['met:melo-message'] });
    const melo = data.npcs.find((n) => n.id === 'melo')!;
    const s = conversation(melo, { friendship, quests, inventory: inv(), ridesRepaired: 0, nameOf: (id) => id.toUpperCase() });
    expect(s.lines.some((l) => l.key === 'talk.meetReady' && l.params?.name === 'NUVIN')).toBe(true);
    expect(s.choices[0]).toMatchObject({ id: 'give', key: 'choice.done', quest: 'melo-message' });
  });
});

describe('small talk', () => {
  const lines = data.story.chatter.melo!;
  it('prefers lines about the moment and cycles without repeating', () => {
    const rainyNight = { part: 'night', season: 'summer', weather: 'rain', level: 0 } as const;
    const ok = eligibleChatter(lines, rainyNight);
    expect(ok[0]!.part ?? ok[0]!.weather ?? ok[0]!.season).toBeTruthy();
    expect(ok.every((l) => (l.minLevel ?? 0) === 0)).toBe(true);
    const said = [0, 1, 2].map((n) => pickChatter(lines, rainyNight, n));
    expect(new Set(said).size).toBe(3);
  });
  it('friendship unlocks more lines', () => {
    const base = { part: 'day', season: 'spring', weather: 'clear' } as const;
    expect(eligibleChatter(lines, { ...base, level: 3 }).length).toBeGreaterThan(eligibleChatter(lines, { ...base, level: 0 }).length);
  });
});

describe('habitats', () => {
  it('every island has at least two fish in every season, and all six can be caught somewhere', () => {
    const caught = new Set<string>();
    for (const zone of Object.keys(data.zones))
      for (const season of SEASONS) {
        const here = speciesHere(data.fish, data.story.habitats.fish, zone, season);
        expect(here.length, `${zone} ${season}`).toBeGreaterThanOrEqual(2);
        here.forEach((f) => caught.add(f.id));
      }
    expect(caught.size).toBe(data.fish.length);
  });
  it('butterflies live on every island at some point of the year', () => {
    for (const zone of Object.keys(data.zones)) {
      const any = SEASONS.some((s) => speciesHere(data.bugs, data.story.habitats.bugs, zone, s).length > 0);
      expect(any, zone).toBe(true);
    }
    expect(speciesHere(data.bugs, {}, 'forest', 'spring')).toHaveLength(data.bugs.length);
  });
});

describe('rides', () => {
  const spin: RideDef = { motion: 'spin', seconds: 9, radius: 1.2, height: 0.5, turns: 3 };
  const wheel: RideDef = { motion: 'wheel', seconds: 10, radius: 2.2, height: 1, turns: 2 };
  const lift: RideDef = { motion: 'lift', seconds: 10, radius: 0, height: 7, turns: 0.5 };
  it('start and end at the same place', () => {
    for (const def of [spin, wheel, lift]) {
      const a = ridePose(def, 0);
      const b = ridePose(def, 1);
      expect(b.x).toBeCloseTo(a.x, 5);
      expect(b.y).toBeCloseTo(a.y, 5);
      expect(b.z).toBeCloseTo(a.z, 5);
    }
  });
  it('the carousel stays at its radius, the wheel goes up to twice its radius, the balloon climbs', () => {
    for (const t of [0.1, 0.37, 0.8]) expect(Math.hypot(ridePose(spin, t).x, ridePose(spin, t).z)).toBeCloseTo(1.2, 5);
    const top = Math.max(...Array.from({ length: 200 }, (_, i) => ridePose(wheel, i / 199).y));
    expect(top).toBeCloseTo(1 + 4.4, 1);
    expect(ridePose(lift, 0.5).y).toBeCloseTo(7.6, 5);
  });
  it('the booth prize follows the weights', () => {
    const prizes = [{ item: 'a', weight: 3 }, { item: 'b', weight: 1 }];
    expect(pickPrize(prizes, 0)).toBe('a');
    expect(pickPrize(prizes, 0.74)).toBe('a');
    expect(pickPrize(prizes, 0.76)).toBe('b');
    expect(pickPrize(prizes, 1)).toBe('b');
  });
});
