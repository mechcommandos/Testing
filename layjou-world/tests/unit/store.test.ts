import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { checkReferences } from '../../src/data/references';
import { Manifest, StoreCatalog } from '../../src/data/schemas';

const manifest = Manifest.parse(JSON.parse(readFileSync('public/assets/manifest.json', 'utf8')));
const raw = () => JSON.parse(readFileSync('src/data/store.json', 'utf8')) as Record<string, unknown> & { products: Array<Record<string, unknown>> };
const storeErrors = (data: ReturnType<typeof loadGameData>) => checkReferences(data, manifest).filter((i) => i.file === 'store.json');

describe('store catalogue', () => {
  it('has one full game, a beach demo, and covers every zone and friend of the base game', () => {
    const data = loadGameData();
    expect(data.store.products.filter((p) => p.kind === 'full_game')).toHaveLength(1);
    expect(data.store.demo.zones).toEqual(['beach']);
    expect(storeErrors(data)).toEqual([]);
  });

  it('never stores a displayed price: the target is configuration in EUR only', () => {
    for (const p of loadGameData().store.products) expect(Object.keys(p)).not.toContain('price');
  });

  it('rejects a second full game and duplicate platform ids', () => {
    const c = raw();
    c.products.push({ ...c.products[0]!, id: 'full_game_bis' });
    const issues = StoreCatalog.safeParse(c).error?.issues.map((i) => i.message) ?? [];
    expect(issues).toContain('exactly one full_game product is required');
    expect(issues).toContain('duplicate ios product id');
  });

  it('reports content left out of both the demo and the full game, and unknown ids', () => {
    const data = loadGameData();
    const full = data.store.products[0]!;
    full.unlocks = { ...full.unlocks, zones: ['forest', 'mountain'], npcs: [...(full.unlocks.npcs ?? []), 'nobody'] };
    const messages = storeErrors(data).map((i) => i.message);
    expect(messages).toContain('zone park is neither in the demo nor in the full game');
    expect(messages).toContain('full_game: unknown npcs nobody');
  });
});
