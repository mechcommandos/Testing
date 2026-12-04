import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { loadBuzzData } from '../../src/buzz/data';

const store = loadGameData().store;
const buzz = loadBuzzData();

describe('Buzz shop catalogue (D7, D22)', () => {
  it('sells accessory packs only, without a price written in the game', () => {
    for (const p of store.products) {
      expect(p.kind).toBe('cosmetic_pack');
      expect(p.targetPrice, p.id).toBeUndefined();
    }
  });

  it('carries no invented or borrowed store id: only ids of this app, once the owner creates them', () => {
    for (const p of store.products) {
      for (const id of Object.values(p.storeProductIds)) expect(id).toMatch(/^com\.layjou\.buzz\./);
    }
  });

  it('never sells what is earned by playing (keepsakes, quest wear) nor the space wear', () => {
    const earned = new Set([...buzz.cosmetics.map((c) => c.id), ...buzz.clothes.map((c) => c.id)]);
    const sold = store.products.flatMap((p) => [...(p.unlocks.clothes ?? []), ...(p.unlocks.skins ?? []), ...(p.unlocks.furniture ?? [])]);
    expect(sold.filter((id) => earned.has(id))).toEqual([]);
    expect(sold.length).toBeGreaterThan(0);
  });
});
