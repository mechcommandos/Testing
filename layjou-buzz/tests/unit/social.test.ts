import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { Inventory } from '../../src/game/items/inventory';
import { Friendship } from '../../src/game/social/friendship';
import { QuestLog } from '../../src/game/social/quests';
import { conversation } from '../../src/game/social/conversation';

const data = loadGameData();
const social = data.gameplay.social;
const favorites = Object.fromEntries(data.npcs.map((n) => [n.id, n.favoriteGifts]));
const melo = data.npcs.find((n) => n.id === 'melo')!;
const inv = () => new Inventory(data.gameplay.inventory, data.items);

describe('Friendship', () => {
  it('gives talk points once a day and levels up at the thresholds', () => {
    const f = new Friendship(social, data.items, favorites);
    expect(f.level('melo')).toBe(0);
    f.talk('melo', 1);
    f.talk('melo', 1);
    expect(f.points('melo')).toBe(social.points.talk);
    f.state.points.melo = social.levels[1]! - 1;
    expect(f.talk('melo', 2)).toBe(1);
    expect(f.level('melo')).toBe(1);
  });

  it('reacts to favorites, liked kinds and neutral gifts; one gift per day', () => {
    const f = new Friendship(social, data.items, favorites);
    expect(f.gift('melo', 'shell', 1).reaction).toBe('favorite');
    expect(f.gift('melo', 'apple', 1).reaction).toBe('already');
    expect(f.gift('melo', 'apple', 2).reaction).toBe('liked');
    expect(f.gift('melo', 'pebbles', 3).reaction).toBe('neutral');
    expect(f.points('melo')).toBe(social.points.favorite + social.points.liked + social.points.neutral);
  });

  it('caps at level 5 (index 4)', () => {
    const f = new Friendship(social, data.items, favorites);
    f.state.points.melo = 10_000;
    expect(f.level('melo')).toBe(4);
  });
});

describe('QuestLog', () => {
  it('runs first-tide: start, ready, complete atomically, once', () => {
    const log = new QuestLog(data.quests);
    const i = inv();
    expect(log.status('first-tide', i)).toBe('unknown');
    expect(log.start('first-tide')).toBe(true);
    expect(log.start('first-tide')).toBe(false);
    i.add('shell', 2);
    expect(log.status('first-tide', i)).toBe('active');
    expect(log.complete('first-tide', i)).toBe(false);
    i.add('shell', 1);
    expect(log.status('first-tide', i)).toBe('ready');
    expect(log.complete('first-tide', i)).toBe(true);
    expect(i.count('shell')).toBe(0);
    expect(i.count('lantern')).toBe(1);
    expect(log.status('first-tide', i)).toBe('done');
    expect(log.start('first-tide')).toBe(false);
  });

  it('gives the items back when the reward does not fit', () => {
    const log = new QuestLog(data.quests);
    log.start('first-tide');
    // Two full slots: handing in 3 of 4 shells frees no slot for the lantern.
    const k = new Inventory({ slots: 2, stackSize: 4, unstackable: [] }, data.items);
    k.add('shell', 4);
    k.add('pebbles', 4);
    expect(log.complete('first-tide', k)).toBe(false);
    expect(k.count('shell')).toBe(4);
    expect(log.status('first-tide', k)).toBe('ready');
  });

  it('plays an encounter only once and rejects unknown quests', () => {
    const log = new QuestLog(data.quests);
    expect(log.markSeen('meet-melo')).toBe(true);
    expect(log.markSeen('meet-melo')).toBe(false);
    expect(() => log.start('nope')).toThrow(/Unknown quest/);
  });
});

describe('conversation', () => {
  it('greets by friendship level and offers to hand in a ready quest', () => {
    const friendship = new Friendship(social, data.items, favorites);
    const quests = new QuestLog(data.quests);
    const inventory = inv();
    let s = conversation(melo, { friendship, quests, inventory });
    expect(s.lines[0]!.key).toBe('talk.hello.0');
    expect(s.choices.map((c) => c.id)).toEqual(['gift', 'bye']);
    quests.start('first-tide');
    s = conversation(melo, { friendship, quests, inventory });
    expect(s.lines[1]).toMatchObject({ key: 'talk.questProgress', params: { count: 3 } });
    inventory.add('shell', 3);
    s = conversation(melo, { friendship, quests, inventory, opening: 'Bonjour' });
    expect(s.lines[0]).toEqual({ key: null, text: 'Bonjour' });
    expect(s.choices[0]).toMatchObject({ id: 'give', quest: 'first-tide' });
  });

  it('every encounter event points to a real quest, dialogue and NPC in both languages', () => {
    for (const e of data.events) {
      const q = data.quests.find((x) => x.id === e.quest)!;
      expect(q).toBeDefined();
      for (const lang of ['fr', 'en'] as const) {
        const d = data.dialogues[lang].find((x) => x.id === e.dialogue);
        expect(d?.speaker).toBe(q.giver);
      }
    }
  });
});
