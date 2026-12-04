import { describe, expect, it } from 'vitest';
import { loadBuzzData } from '../../src/buzz/data';
import { stationRects } from '../../src/buzz/decor';
import { questGarments, spaceGarments } from '../../src/buzz/outfit';
import { BuzzSaveV1, newBuzzSave } from '../../src/buzz/save';
import { BuzzEngine } from '../../src/data/buzzSchemas';
import { parseData, loadGameData } from '../../src/data/index';
import { CabinLayout } from '../../src/game/home/layout';
import engineJson from '../../src/data/game/buzz-engine.json';
import fr from '../../src/i18n/items.fr.json';
import en from '../../src/i18n/items.en.json';

const data = loadBuzzData();
const world = loadGameData();
const engine = parseData('buzz-engine.json', BuzzEngine, engineJson);

describe('Buzz cabin decoration (D18)', () => {
  it('offers only World furniture, with names in both languages', () => {
    const ids = new Set(world.furniture.map((f) => f.id));
    for (const id of engine.decor.catalog) {
      expect(ids.has(id), id).toBe(true);
      expect(fr, id).toHaveProperty([`furniture.${id}`]);
      expect(en, id).toHaveProperty([`furniture.${id}`]);
    }
  });

  it('fixed stations block placement, the free floor does not', () => {
    const interior = { minX: -1.65, maxX: 1.65, minZ: -1.65, maxZ: 1.65 };
    const stations = stationRects([{ minX: -0.5, maxX: 0.5, minZ: 1.2, maxZ: 1.65 }], 0.05);
    const layout = new CabinLayout(interior, 0.25, () => ({ w: 0.5, d: 0.5 }), { cabin: 'cabin_space_cloud', items: [], nextUid: 1 }, stations);
    expect(layout.canPlace({ furniture: 'vase', x: 0, z: 1.4, rot: 0 })).toBe(false);
    expect(layout.canPlace({ furniture: 'vase', x: 0, z: 0, rot: 0 })).toBe(true);
    const placed = layout.place('vase', 0, 0, 1.4)!;
    expect(placed).not.toBeNull();
    expect(placed.z + 0.25).toBeLessThanOrEqual(1.15 + 1e-6);
  });

  it('without obstacles World behaviour is unchanged', () => {
    const layout = new CabinLayout({ minX: -1, maxX: 1, minZ: -1, maxZ: 1 }, 0.5, () => ({ w: 0.5, d: 0.5 }), { cabin: 'c', items: [], nextUid: 1 });
    expect(layout.canPlace({ furniture: 'vase', x: 0.75, z: 0.75, rot: 0 })).toBe(true);
  });
});

describe('Buzz wardrobe (D18)', () => {
  it('space wear keeps its data and finds the pipeline icons', () => {
    const garments = spaceGarments(data, (id) => id.startsWith('icon_prairie_'), 'icon.fallback');
    expect(garments.map((g) => g.id).sort()).toEqual(data.clothes.map((c) => c.id).sort());
    expect(garments.find((g) => g.id === 'outfit_space_pilot')).toMatchObject({ socket: 'head', model: 'wear_space_helmet', icon: 'icon_prairie_wear_space_helmet' });
    expect(spaceGarments(data, () => false, 'icon.fallback')[0]!.icon).toBe('icon.fallback');
  });

  it('only the pilot helmet waits for a quest (Tournelle)', () => {
    expect([...questGarments(data)]).toEqual([['outfit_space_pilot', 'wear_space_helmet']]);
  });

  it('wear names exist in both languages', () => {
    for (const c of data.clothes) {
      expect(fr).toHaveProperty([`item.${c.id}`]);
      expect(en).toHaveProperty([`item.${c.id}`]);
    }
  });

  it('saves the layout, the skin and the dyed wear', () => {
    const save = {
      ...newBuzzSave('planet_pastelia'),
      layout: { cabin: 'cabin_space_cloud', items: [{ uid: 1, furniture: 'fern-pot', variant: 0, x: 0.5, z: -0.5, rot: 1 as const }], nextUid: 2 },
      skin: 'skin-royal',
      outfit: { head: null, body: { id: 'outfit_space_suit', dye: '#ffd36e' }, feet: null },
    };
    expect(BuzzSaveV1.parse(save)).toEqual(save);
    expect(() => BuzzSaveV1.parse({ ...save, outfit: { ...save.outfit, body: { id: 'x', dye: 'yellow' } } })).toThrow();
  });
});
