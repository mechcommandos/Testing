import { describe, expect, it } from 'vitest';
import { loadBuzzData } from '../../src/buzz/data';
import { PuzzleRun, gesturePuzzle, planetPuzzle, puzzleKind, puzzleProps, puzzleResult } from '../../src/buzz/puzzles';
import { BuzzEngine } from '../../src/data/buzzSchemas';
import engineJson from '../../src/data/game/buzz-engine.json';

const data = loadBuzzData();
const puzzle = (planet: string) => {
  const p = planetPuzzle(data, planet);
  if (!p) throw new Error(planet);
  return p;
};

describe('world puzzles (D21)', () => {
  it('each puzzle planet has a world puzzle whose props are in its zone; Playora keeps its park', () => {
    const kinds = Object.fromEntries(['planet_cristallis', 'planet_aquarion', 'planet_ferraille', 'planet_nebuleuse'].map((p) => [p, puzzleKind(puzzle(p))]));
    expect(kinds).toEqual({ planet_cristallis: 'mirrors', planet_aquarion: 'carry', planet_ferraille: 'assemble', planet_nebuleuse: 'route' });
    expect(planetPuzzle(data, 'planet_playora')).toBeNull();
    expect(planetPuzzle(data, 'planet_pastelia')).toBeNull();
    for (const planet of Object.keys(kinds)) {
      const p = puzzle(planet);
      const models = data.zones.get(planet)!.props.map((x) => x.model);
      for (const m of [...puzzleProps(p), puzzleResult(p) ?? models[0]!]) expect(models, `${planet} ${m}`).toContain(m);
    }
  });

  it('engine settings name a step and solved sound for each world puzzle', () => {
    const engine = BuzzEngine.parse(engineJson);
    for (const planet of ['planet_cristallis', 'planet_aquarion', 'planet_ferraille', 'planet_nebuleuse']) expect(engine.puzzles[puzzle(planet).id]).toBeDefined();
  });

  it('Cristallis: quarter turns until both mirrors face their receivers; the first solve is reported once', () => {
    const run = new PuzzleRun(puzzle('planet_cristallis'));
    expect(run.state).toEqual([0, 1]);
    expect(run.touch('prop_space_cristallis_rotor')).toBe('match'); // 0 → 1
    expect(run.touch('prop_space_cristallis_dial')).toBe('turn'); // 1 → 2
    expect(run.touch('prop_space_cristallis_dial')).toBe('solved'); // 2 → 3
    expect(run.solved).toBe(true);
    expect(run.touch('prop_space_cristallis_rotor')).toBe('turn'); // repeatable: it turns on, but stays solved
    expect(run.solved).toBe(true);
    for (let i = 0; i < 3; i++) run.touch('prop_space_cristallis_rotor');
    expect(run.aligned('prop_space_cristallis_rotor')).toBe(true);
    expect(run.touch('prop_space_cristallis_moon')).toBe('none');
  });

  it('Aquarion: one bubble at a time, from each pearl to the bell', () => {
    const run = new PuzzleRun(puzzle('planet_aquarion'));
    const bell = 'prop_space_aquarion_bell_1';
    expect(run.touch(bell)).toBe('need');
    expect(run.touch('prop_space_aquarion_pearl_2')).toBe('take');
    expect(run.carrying).toBe(true);
    expect(run.active('prop_space_aquarion_pearl_1')).toBe(false); // hands full
    expect(run.touch('prop_space_aquarion_pearl_1')).toBe('busy');
    expect(run.touch(bell)).toBe('deliver');
    expect(run.touch('prop_space_aquarion_pearl_2')).toBe('none'); // used
    run.touch('prop_space_aquarion_pearl_1');
    run.touch(bell);
    run.touch('prop_space_aquarion_pearl_3');
    expect(run.progress).toEqual({ done: 2, total: 3 });
    expect(run.touch(bell)).toBe('solved');
    expect(run.carrying).toBe(false);
    expect(run.active(bell)).toBe(false);
  });

  it('Ferraille: three washers, then each on its outline', () => {
    const run = new PuzzleRun(puzzle('planet_ferraille'));
    const crank = 'prop_space_ferraille_crank_1';
    run.touch('prop_space_ferraille_washer_1');
    expect(run.touch(crank)).toBe('need');
    expect(run.place(0, 0)).toBe('none'); // not all collected
    run.touch('prop_space_ferraille_washer_5');
    run.touch('prop_space_ferraille_washer_3');
    expect(run.active('prop_space_ferraille_washer_3')).toBe(false);
    expect(run.touch(crank)).toBe('panel');
    expect(run.place(0, 1)).toBe('wrong');
    expect(run.place(0, 0)).toBe('match');
    expect(run.place(0, 0)).toBe('none');
    expect(run.place(2, 2)).toBe('match');
    expect(run.progress).toEqual({ done: 2, total: 3 });
    expect(run.place(1, 1)).toBe('solved');
  });

  it('Nébuleuse: vanes in order; skipping one sends you back to the last (updraft)', () => {
    const run = new PuzzleRun(puzzle('planet_nebuleuse'));
    const perch = 'prop_space_nebuleuse_perch_1';
    expect(run.touch('prop_space_nebuleuse_vane_3')).toBe('back');
    expect(run.touch('prop_space_nebuleuse_vane_1')).toBe('take');
    expect(run.carrying).toBe(true);
    expect(run.touch(perch)).toBe('need');
    expect(run.touch('prop_space_nebuleuse_vane_5')).toBe('back');
    expect(run.state).toEqual([1]);
    run.touch('prop_space_nebuleuse_vane_3');
    run.touch('prop_space_nebuleuse_vane_5');
    expect(run.touch(perch)).toBe('solved');
  });

  it('a saved state is restored; a state of the wrong shape is ignored', () => {
    const p = puzzle('planet_aquarion');
    expect(new PuzzleRun(p, [3, 0]).progress).toEqual({ done: 2, total: 3 });
    expect(new PuzzleRun(p, [1, 2, 3]).state).toEqual([0, 0]);
    expect(new PuzzleRun(p, [0, 0], true).active('prop_space_aquarion_bell_1')).toBe(false);
  });

  it('the puzzle gesture of each quest: Cristallis align, the middle gesture elsewhere', () => {
    const q = (id: string) => data.quests.find((x) => x.id === id)!;
    expect([0, 1, 2].map((i) => gesturePuzzle(q('quest_cristallis_herbarium'), i))).toEqual([null, 'puzzle_cristallis_light', null]);
    expect([0, 1, 2].map((i) => gesturePuzzle(q('quest_ondelie'), i))).toEqual([null, 'puzzle_aquarion_bulles', null]);
    expect(gesturePuzzle(q('quest_rivelo'), 1)).toBe('puzzle_ferraille_engrenages');
    expect(gesturePuzzle(q('quest_velune'), 1)).toBe('puzzle_nebuleuse_courants');
    // Quests without a world puzzle are never gated.
    for (const quest of data.quests) {
      for (let i = 0; i < quest.steps.length; i++) {
        const id = gesturePuzzle(quest, i);
        if (id && id !== 'puzzle_playora_inauguration') expect(data.puzzles.some((p) => p.id === id && puzzleKind(p))).toBe(true);
      }
    }
  });
});
