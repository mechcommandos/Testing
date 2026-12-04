import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { checkReferences } from '../../src/data/references';
import { Manifest, StoreCatalog } from '../../src/data/schemas';

const manifest = Manifest.parse(JSON.parse(readFileSync('public/assets/manifest.json', 'utf8')));
const raw = () => JSON.parse(readFileSync('src/data/store.json', 'utf8')) as Record<string, unknown> & { products: Array<Record<string, unknown>> };
const storeErrors = (data: ReturnType<typeof loadGameData>) => checkReferences(data, manifest).filter((i) => i.file === 'store.json');
const pack = (id: string, unlocks: Record<string, string[]>) => ({
  id,
  kind: 'cosmetic_pack',
  entitlement: id,
  storeProductIds: { ios: `com.layjou.world.${id}`, android: `com.layjou.world.${id}` },
  targetPrice: { amount: 1.99, currency: 'EUR' },
  title: { fr: 'Pack', en: 'Pack' },
  description: { fr: 'Pack', en: 'Pack' },
  unlocks,
});

describe('store catalogue (accessories only)', () => {
  it('sells no game content: only accessory packs, all of them known', () => {
    const data = loadGameData();
    for (const p of data.store.products) {
      expect(p.kind).toBe('cosmetic_pack');
      expect(Object.keys(p.unlocks).every((k) => ['furniture', 'clothes', 'skins'].includes(k))).toBe(true);
    }
    expect(storeErrors(data)).toEqual([]);
  });

  it('never stores a displayed price: the target is configuration in EUR only', () => {
    for (const p of loadGameData().store.products) expect(Object.keys(p)).not.toContain('price');
  });

  it('rejects a full game, zones or friends for sale, empty packs and duplicate ids', () => {
    const c = raw();
    c.products = [{ ...pack('a', { clothes: ['x'] }), kind: 'full_game' }];
    expect(StoreCatalog.safeParse(c).success).toBe(false);
    c.products = [pack('a', { zones: ['forest'] } as never)];
    expect(StoreCatalog.safeParse(c).success).toBe(false);
    c.products = [pack('a', {})];
    expect(StoreCatalog.safeParse(c).error?.issues.map((i) => i.message)).toContain('a pack unlocks at least one accessory');
    c.products = [pack('a', { clothes: ['x'] }), pack('a', { clothes: ['y'] })];
    const issues = StoreCatalog.safeParse(c).error?.issues.map((i) => i.message) ?? [];
    expect(issues).toContain('duplicate product id');
    expect(issues).toContain('duplicate ios product id');
  });

  it('reports unknown accessories', () => {
    const data = loadGameData();
    data.store.products = [StoreCatalog.parse({ ...raw(), products: [pack('p', { furniture: ['nothing-here'] })] }).products[0]!];
    expect(storeErrors(data).map((i) => i.message)).toContain('p: unknown furniture nothing-here');
  });
});
