import { describe, expect, it } from 'vitest';
import { loadBuzzData } from '../../src/buzz/data';
import { groundLooks } from '../../src/buzz/planetGround';
import { BuzzEngine } from '../../src/data/buzzSchemas';
import { parseData } from '../../src/data/parse';
import engineJson from '../../src/data/game/buzz-engine.json';
import palette from '../../tools/assets/palette.json';

const data = loadBuzzData();
const engine = parseData('buzz-engine.json', BuzzEngine, engineJson);

describe('Buzz planet ground (D19)', () => {
  it('every planet has 4 looks made of palette colours', () => {
    for (const p of data.universe.planets) {
      const looks = groundLooks(engine.ground, p.id, data.zones.get(p.id)?.splatChannels);
      expect(looks, p.id).toHaveLength(4);
      for (const l of looks!) for (const c of [l.base, l.shade, l.accent]) expect(palette, `${p.id} ${l.name}`).toHaveProperty([c]);
    }
    for (const c of [engine.ground.warm, engine.ground.cool]) expect(palette).toHaveProperty([c]);
  });

  it('follows the splat channel names of the zone when it gives them', () => {
    const zone = data.zones.get('planet_pastelia')!;
    expect(zone.splatChannels).toBeDefined();
    expect(groundLooks(engine.ground, 'planet_pastelia', zone.splatChannels)!.map((l) => l.name)).toEqual(zone.splatChannels);
    const reversed = [...zone.splatChannels!].reverse();
    expect(groundLooks(engine.ground, 'planet_pastelia', reversed)!.map((l) => l.base)).toEqual(
      reversed.map((n) => engine.ground.planets.planet_pastelia!.find((l) => l.name === n)!.base),
    );
  });

  it('unknown planet: no ground (the pipeline material stays)', () => {
    expect(groundLooks(engine.ground, 'planet_nowhere')).toBeNull();
  });
});
