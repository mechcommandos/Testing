import { describe, expect, it } from 'vitest';
import { arrowTo, guideGoal, type GuideInput } from '../../src/buzz/guide';
import { loadBuzzData } from '../../src/buzz/data';
import { PuzzleRun, nextProps, planetPuzzle } from '../../src/buzz/puzzles';
import { speakable } from '../../src/core/voice';
import fr from '../../src/i18n/ui.fr.json';
import en from '../../src/i18n/ui.en.json';

const base: GuideInput = {
  place: 'planet',
  aliens: [{ id: 'a', name: 'Bulbine', x: 5, z: 0, quest: { status: 'unknown', item: 'dew', puzzle: null } }],
  pickups: [
    { item: 'dew', x: 10, z: 0 },
    { item: 'dew', x: 2, z: 1 },
    { item: 'shell', x: 1, z: 0 },
  ],
  puzzle: null,
  hull: { x: -4, z: 0 },
  console: { x: 0, z: 1 },
  canExplore: false,
  player: { x: 0, z: 0 },
};
const withStatus = (status: 'unknown' | 'active' | 'ready' | 'gestures' | 'done', puzzle: string | null = null): GuideInput => ({
  ...base,
  aliens: [{ ...base.aliens[0]!, quest: { status, item: 'dew', puzzle } }],
});

describe('the wordless guide (D26)', () => {
  it('follows the quest: meet the friend, find the nearest item, come back, then the gestures', () => {
    expect(guideGoal(withStatus('unknown'))).toMatchObject({ kind: 'npc', name: 'Bulbine', x: 5 });
    expect(guideGoal(withStatus('active'))).toMatchObject({ kind: 'pickup', item: 'dew', x: 2, z: 1 });
    expect(guideGoal(withStatus('ready'))).toMatchObject({ kind: 'npc', id: 'npc:a:ready' });
    expect(guideGoal(withStatus('gestures'))).toMatchObject({ kind: 'npc', id: 'npc:a:gestures' });
  });

  it('points at the planet puzzle when a gesture waits for it, and at nothing when the item is not there yet', () => {
    const g = { ...withStatus('gestures', 'p1'), puzzle: { id: 'p1', targets: [{ id: 'far', x: 30, z: 0 }, { id: 'near', x: 3, z: 0 }] } };
    expect(guideGoal(g)).toMatchObject({ kind: 'puzzle', x: 3 });
    expect(guideGoal({ ...withStatus('active'), pickups: [] })).toBeNull();
  });

  it('once the planet is done: the ship when a new planet is open, then the console aboard', () => {
    expect(guideGoal(withStatus('done'))).toBeNull();
    expect(guideGoal({ ...withStatus('done'), canExplore: true })).toMatchObject({ kind: 'hull', x: -4 });
    expect(guideGoal({ ...base, place: 'ship', canExplore: true })).toMatchObject({ kind: 'console' });
    expect(guideGoal({ ...base, place: 'ship' })).toBeNull();
  });

  it('the edge arrow: ahead points up, behind points down, the right stays on the right', () => {
    const cam = { x: 0, z: 0 };
    const fwd = { x: 0, z: -2 };
    expect(arrowTo(cam, fwd, { x: 0, z: -5 })).toMatchObject({ y: -1, front: true });
    expect(arrowTo(cam, fwd, { x: 0, z: 5 })).toMatchObject({ y: 1, front: false });
    expect(arrowTo(cam, fwd, { x: 5, z: 0 }).x).toBeCloseTo(1);
    expect(arrowTo(cam, fwd, { x: -5, z: 0 }).front).toBe(false);
  });

  it('the next props of each world puzzle', () => {
    const data = loadBuzzData();
    const run = (planet: string) => new PuzzleRun(planetPuzzle(data, planet)!);
    const mirrors = run('planet_cristallis');
    expect(nextProps(mirrors)).toHaveLength(2);
    mirrors.touch('prop_space_cristallis_rotor');
    expect(nextProps(mirrors)).toEqual(['prop_space_cristallis_dial']);
    const carry = run('planet_aquarion');
    expect(nextProps(carry)).toHaveLength(3);
    carry.touch('prop_space_aquarion_pearl_2');
    expect(nextProps(carry)).toEqual(['prop_space_aquarion_bell_1']);
    const route = run('planet_nebuleuse');
    expect(nextProps(route)).toEqual(['prop_space_nebuleuse_vane_1']);
    for (const v of [1, 3, 5]) route.touch(`prop_space_nebuleuse_vane_${v}`);
    expect(nextProps(route)).toEqual(['prop_space_nebuleuse_perch_1']);
    route.touch('prop_space_nebuleuse_perch_1');
    expect(nextProps(route)).toEqual([]);
  });

  it('every guide line exists in both languages and can be spoken', () => {
    for (const k of ['move', 'npc', 'pickup', 'puzzle', 'hull', 'console']) {
      for (const lang of [fr, en] as Record<string, string>[]) expect(speakable(lang[`guide.${k}`] ?? '').length, k).toBeGreaterThan(8);
    }
  });
});
