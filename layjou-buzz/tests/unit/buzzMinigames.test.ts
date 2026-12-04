import { describe, expect, it } from 'vitest';
import { Bubbles, Constellation, Karts, Rhythm, StarRain, createGame, starsFor, type MiniGame, type Tier } from '../../src/buzz/minigames/logic';
import { loadBuzzData } from '../../src/buzz/data';

const data = loadBuzzData();
const run = (g: MiniGame, seconds: number, each?: (g: MiniGame) => void) => {
  for (let t = 0; t < seconds && !g.done; t += 1 / 60) {
    each?.(g);
    g.update(1 / 60);
  }
};

describe('Playora mini-games (D20)', () => {
  it('every Playora mini-game has a playable control, for each tier', () => {
    expect(data.minigames).toHaveLength(5);
    for (const m of data.minigames) for (const tier of [0, 1, 2] as Tier[]) expect(createGame(m.control, tier, 7).control).toBe(m.control);
  });

  it('stars never go below one', () => {
    expect([0, 1, 2, 3, 50].map(starsFor)).toEqual([3, 2, 2, 1, 1]);
  });

  it('star rain: following the stars fills the three notches without a miss', () => {
    for (const tier of [0, 1, 2] as Tier[]) {
      const g = new StarRain(tier, () => 0.2);
      run(g, 30, () => {
        const s = g.stars[0];
        if (s) g.pointer({ type: 'move', x: s.x, y: 0.9 });
      });
      expect(g.done, `tier ${tier}`).toBe(true);
      expect(g.mistakes).toBe(0);
    }
  });

  it('star rain: a missed star costs a star, then falls again', () => {
    const g = new StarRain(0, () => 0.5);
    g.pointer({ type: 'down', x: 0.1, y: 0.9 });
    run(g, 6);
    expect(g.mistakes).toBeGreaterThan(0);
    expect(g.done).toBe(false);
    run(g, 30, () => g.pointer({ type: 'move', x: 0.5, y: 0.9 }));
    expect(g.done).toBe(true);
  });

  it('karts: steering into each gate reaches the finish; a missed gate comes back', () => {
    const g = new Karts(2, () => 0.5);
    let missedOnce = false;
    run(g, 60, (k) => {
      const kart = k as Karts;
      const next = kart.gates.filter((x) => x.at > kart.distance).sort((a, b) => a.at - b.at)[0];
      if (!next) return;
      const x = !missedOnce && kart.passed === 1 ? 1 - next.x : next.x;
      kart.pointer({ type: 'move', x, y: 0.8 });
      if (kart.mistakes > 0) missedOnce = true;
    });
    expect(g.done).toBe(true);
    expect(g.mistakes).toBe(1);
  });

  it('bubbles: the bouquet in order; a wrong ring only costs a star', () => {
    for (const tier of [0, 1, 2] as Tier[]) {
      const g = new Bubbles(tier, () => 0.4);
      const wrong = Bubbles.RINGS.find((r) => r.shape !== g.pattern[0])!;
      g.pointer({ type: 'down', x: wrong.x, y: wrong.y });
      for (const s of g.pattern) {
        const r = Bubbles.RINGS.find((x) => x.shape === s)!;
        g.pointer({ type: 'down', x: r.x, y: r.y });
      }
      expect(g.done).toBe(true);
      expect(g.mistakes).toBe(1);
    }
    expect(new Bubbles(1, () => 0.1).pattern).toHaveLength(4);
  });

  it('rhythm: tapping on the expected beats wins; silences are not taps', () => {
    for (const tier of [0, 1, 2] as Tier[]) {
      const g = new Rhythm(tier, () => 0);
      let last = -1;
      run(g, 40, () => {
        const arrival = Math.round(g.time / Rhythm.PERIOD);
        const beat = arrival - 1;
        if (beat > last && Math.abs(g.time - arrival * Rhythm.PERIOD) < 0.05 && g.expects(beat)) {
          last = beat;
          g.pointer({ type: 'down', x: 0.5, y: 0.5 });
        }
      });
      expect(g.done, `tier ${tier}`).toBe(true);
      expect(g.mistakes).toBe(0);
    }
    const early = new Rhythm(0, () => 0);
    early.update(0.5);
    early.pointer({ type: 'down', x: 0.5, y: 0.5 });
    expect(early.mistakes).toBe(1);
  });

  it('constellation: two taps or a slide link the stars; tier 3 is turned', () => {
    const taps = new Constellation(0, () => 0.5);
    for (const p of taps.points.slice(1)) taps.pointer({ type: 'down', ...p });
    expect(taps.done).toBe(true);
    const slide = new Constellation(1, () => 0.5);
    slide.pointer({ type: 'down', ...slide.points[0]! });
    for (const p of slide.points.slice(1)) slide.pointer({ type: 'move', ...p });
    expect(slide.done).toBe(true);
    expect(slide.mistakes).toBe(0);
    const turned = new Constellation(2, () => 0.5);
    expect(turned.points[0]).not.toEqual(slide.points[0]);
    turned.pointer({ type: 'down', ...turned.points[3]! });
    expect(turned.mistakes).toBe(1);
  });
});

import { inaugurated, minigameOf, parkRides } from '../../src/buzz/park';
import { keepsakeGarments } from '../../src/buzz/outfit';
import { BuzzEngine } from '../../src/data/buzzSchemas';
import { parseData } from '../../src/data/parse';
import engineJson from '../../src/data/game/buzz-engine.json';
import fr from '../../src/i18n/ui.fr.json';
import en from '../../src/i18n/ui.en.json';
import itemsFr from '../../src/i18n/items.fr.json';
import itemsEn from '../../src/i18n/items.en.json';
import playoraManifest from '../../public/assets/buzz/playora/manifest.json';

describe('Playora park (D20)', () => {
  it('the six rides come from the inauguration puzzle; only Playora has them', () => {
    expect(parkRides(data, 'planet_playora').map((r) => r.id).sort()).toEqual(
      ['attraction_arcade', 'attraction_bubbles', 'attraction_carousel', 'attraction_coaster', 'attraction_karts', 'attraction_wheel'],
    );
    expect(parkRides(data, 'planet_pastelia')).toEqual([]);
  });

  it('five rides have a mini-game, the coaster is a panoramic ride', () => {
    expect(minigameOf(data, 'attraction_wheel')?.id).toBe('minigame_stars');
    expect(minigameOf(data, 'attraction_coaster')).toBeNull();
  });

  it('the park reopens with all six rides restored', () => {
    const all = parkRides(data, 'planet_playora').map((r) => r.id);
    expect(inaugurated(data, 'planet_playora', all.slice(1))).toBe(false);
    expect(inaugurated(data, 'planet_playora', all)).toBe(true);
    expect(inaugurated(data, 'planet_pastelia', all)).toBe(false);
  });

  it('keepsakes become wardrobe garments with their ride icon', () => {
    const g = keepsakeGarments(data, (id) => id.startsWith('icon_playora_ride_'), 'icon.fallback');
    expect(g.find((x) => x.id === 'cosmetic_star_pin')).toMatchObject({ socket: 'body', icon: 'icon_playora_ride_playora_wheel_restored' });
  });

  it('every text and sound of the park exists', () => {
    for (const m of data.minigames) {
      for (const k of [`minigame.${m.id}`, `minigame.${m.id}.rules`, ...[0, 1, 2].map((i) => `minigame.${m.id}.tier.${i}`)]) {
        expect(fr, k).toHaveProperty([k]);
        expect(en, k).toHaveProperty([k]);
      }
      expect(itemsFr).toHaveProperty([`item.${m.reward}`]);
      expect(itemsEn).toHaveProperty([`item.${m.reward}`]);
    }
    for (const r of parkRides(data, 'planet_playora')) expect(fr).toHaveProperty([`ride.${r.id}`]);
    const engine = parseData('buzz-engine.json', BuzzEngine, engineJson);
    const ids = new Set(JSON.stringify(playoraManifest).match(/"id":\s*"[^"]+"/g)!.map((x) => x.split('"')[3]));
    for (const id of Object.values(engine.park.sounds)) expect(ids.has(id), id).toBe(true);
  });
});
