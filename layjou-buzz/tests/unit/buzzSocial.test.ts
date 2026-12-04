import { describe, expect, it } from 'vitest';
import { loadBuzzData } from '../../src/buzz/data';
import { BuzzQuestLog, alienLine, dialogueTier, eventsOnQuests, plantEvent, stepKey } from '../../src/buzz/social';
import { starMap } from '../../src/buzz/progress';
import { BuzzSaveV1, newBuzzSave } from '../../src/buzz/save';
import { Friendship } from '../../src/game/social/friendship';
import { worldItems } from '../../src/buzz/items';
import { loadGameData } from '../../src/data/index';
import fr from '../../src/i18n/ui.fr.json';
import en from '../../src/i18n/ui.en.json';

const data = loadBuzzData();
const world = loadGameData();

describe('Buzz dialogues (D4)', () => {
  it('maps the 5 World friendship levels onto the 3 bible tiers', () => {
    expect([0, 1, 2, 3, 4].map(dialogueTier)).toEqual([0, 0, 1, 1, 2]);
    expect(dialogueTier(-1)).toBe(0);
    expect(dialogueTier(9)).toBe(2);
  });

  it('has 96 FR/EN pairs: 8 aliens × 3 tiers × 4 lines, same ids', () => {
    expect(data.dialogues.fr).toHaveLength(96);
    expect(data.dialogues.en.map((l) => l.id).sort()).toEqual(data.dialogues.fr.map((l) => l.id).sort());
    for (const a of data.aliens) {
      for (const tier of [0, 1, 2]) {
        expect(data.dialogues.fr.filter((l) => l.speaker === a.id && l.friendshipLevel === tier)).toHaveLength(4);
      }
    }
  });

  it('rotates through the four lines of the tier', () => {
    const seen = new Set([0, 1, 2, 3, 4].map((n) => alienLine(data, 'fr', 'npc_bulbine', 0, n)!.id));
    expect(seen.size).toBe(4);
    expect(alienLine(data, 'en', 'npc_bulbine', 4, 0)!.text).toMatch(/\w/);
    expect(alienLine(data, 'fr', 'npc_nobody', 0, 0)).toBeNull();
  });
});

describe('Buzz quests in three gestures', () => {
  it('every gesture and quest has a FR and EN label', () => {
    for (const q of data.quests) {
      expect(q.steps).toHaveLength(3);
      for (const key of [`quest.${q.id}`, ...q.steps.map(stepKey)]) {
        expect(fr, key).toHaveProperty([key]);
        expect(en, key).toHaveProperty([key]);
      }
    }
  });

  it('item, then three gestures, then done', () => {
    const log = new BuzzQuestLog(data);
    const id = log.questOf('npc_bulbine')!;
    let has = false;
    const bag = () => has;
    expect(log.status(id, bag)).toBe('unknown');
    expect(log.start(id)).toBe(true);
    expect(log.start(id)).toBe(false);
    expect(log.status(id, bag)).toBe('active');
    has = true;
    expect(log.status(id, bag)).toBe('ready');
    expect(log.handIn(id)).toBe(true);
    expect(log.status(id, bag)).toBe('gestures');
    expect(log.nextGesture(id)).toBe(0);
    expect(log.gesture(id)).toBe(false);
    expect(log.gesture(id)).toBe(false);
    expect(log.nextGesture(id)).toBe(2);
    expect(log.gesture(id)).toBe(true);
    expect(log.status(id, bag)).toBe('done');
    expect(log.start(id)).toBe(false);
    expect(new BuzzQuestLog(data, log.state).status(id, bag)).toBe('done');
  });

  it('the quest chain opens every planet (repair, then five star-seeds planted)', () => {
    const done: string[] = [];
    const events = new Set<string>();
    const log = new BuzzQuestLog(data);
    for (let round = 0; round < 10; round++) {
      const open = new Set(starMap(data.universe, events).filter((p) => p.status === 'open').map((p) => p.planet));
      for (const a of data.aliens) {
        const planet = [...data.zones.values()].find((z) => z.characters.some((c) => c.speaker === a.id))?.planet ?? null;
        const q = log.questOf(a.id);
        if (!q || done.includes(q) || (planet && !open.has(planet))) continue;
        done.push(q);
      }
      for (const e of eventsOnQuests(data, done)) events.add(e);
      for (const q of data.quests) {
        const e = plantEvent(data, q.reward, done);
        if (e) events.add(e);
      }
    }
    expect(starMap(data.universe, events).every((p) => p.status === 'open')).toBe(true);
    expect(events.has('event_space_first_seed')).toBe(true);
  });

  it('a seed cannot be planted before its quests are done', () => {
    expect(plantEvent(data, 'item_cristallis_seed', [])).toBeNull();
    expect(plantEvent(data, 'item_cristallis_seed', ['quest_cristallis_herbarium'])).toBe('event_cristallis_seed');
    expect(plantEvent(data, 'item_playora_seed', ['quest_pomplin'])).toBeNull();
    expect(plantEvent(data, 'item_space_dew', ['quest_space_bulbine'])).toBeNull();
  });
});

describe('Buzz friendship', () => {
  it('uses World’s 5 levels with alien favourites', () => {
    const f = new Friendship(world.gameplay.social, worldItems(data), { npc_miralou: ['item_cristallis_prism'] });
    expect(f.level('npc_miralou')).toBe(0);
    expect(f.gift('npc_miralou', 'item_cristallis_prism', 1).reaction).toBe('favorite');
    f.questDone('npc_miralou');
    expect(f.level('npc_miralou')).toBeGreaterThanOrEqual(1);
  });

  it('saves friendship, quests, talks and wardrobe', () => {
    const save = {
      ...newBuzzSave('planet_pastelia'),
      friendship: { points: { npc_bulbine: 20 }, lastTalkDay: { npc_bulbine: 1 }, lastGiftDay: {} },
      quests: { active: [], gestures: { quest_space_tournelle: 1 }, done: ['quest_space_bulbine'] },
      talks: { npc_bulbine: 3 },
      wardrobe: ['wear_space_helmet'],
    };
    expect(BuzzSaveV1.parse(save)).toEqual(save);
    expect(() => BuzzSaveV1.parse({ ...save, quests: { active: [], gestures: { q: -1 }, done: [] } })).toThrow();
  });
});
