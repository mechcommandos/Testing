import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import type { KeyValueStore } from '../../src/core/save';
import { createEntitlements, EntitlementService, MockPurchaseService } from '../../src/core/store';
import { decodeCache, encodeCache, ENTITLEMENT_CACHE_KEY } from '../../src/core/store/entitlements';
import { UnavailablePurchaseService } from '../../src/core/store/purchases';
import { drawQuestion, GateGuard, isCorrect, spell } from '../../src/core/store/parentalGate';
import { rng } from '../../src/game/world/weather';

import { StoreCatalog } from '../../src/data/schemas';

// A test catalogue: one accessory pack (the real store.json may hold none yet).
const catalog = StoreCatalog.parse({
  ...loadGameData().store,
  products: [
    {
      id: 'pack_star',
      kind: 'cosmetic_pack',
      entitlement: 'pack_star',
      storeProductIds: { ios: 'com.layjou.world.pack_star', android: 'com.layjou.world.pack_star' },
      targetPrice: { amount: 1.99, currency: 'EUR' },
      title: { fr: 'Étoile', en: 'Star' },
      description: { fr: 'Étoile', en: 'Star' },
      unlocks: { clothes: ['cap-5', 'bow-5'] },
    },
  ],
});
const full = catalog.products[0]!;
const open = (ent: EntitlementService) => ent.unlocked('clothes', 'cap-5');

function memory(): { kv: () => Promise<KeyValueStore>; map: Map<string, string> } {
  const map = new Map<string, string>();
  const store: KeyValueStore = {
    get: async ({ key }) => ({ value: map.get(key) ?? null }),
    set: async ({ key, value }) => void map.set(key, value),
    remove: async ({ key }) => void map.delete(key),
  };
  return { kv: async () => store, map };
}

async function setup(prepare?: (mock: MockPurchaseService) => Promise<void> | void) {
  const mem = memory();
  const mock = new MockPurchaseService(catalog.products, mem.kv, () => 'fr-FR', () => 1000);
  const ent = new EntitlementService(mock, catalog, mem.kv, 'android');
  await mock.init();
  await prepare?.(mock);
  await ent.start();
  return { mem, mock, ent };
}

describe('entitlements and locks', () => {
  it('only sold accessories are locked; everything else is free', async () => {
    const { ent } = await setup();
    expect(open(ent)).toBe(false);
    expect(ent.unlocked('clothes', 'cap-1')).toBe(true);
    expect(ent.unlocked('furniture', 'daybed')).toBe(true);
  });

  it('buying a pack unlocks its accessories and is cached for offline starts', async () => {
    const { ent, mem, mock } = await setup();
    let changes = 0;
    ent.onChange(() => changes++);
    const r = await ent.purchase(full);
    expect(r.status).toBe('purchased');
    expect(open(ent)).toBe(true);
    expect(changes).toBe(1);
    // Next start, offline: the cache keeps the game unlocked.
    mock.behavior = 'offline';
    const again = new EntitlementService(mock, catalog, mem.kv, 'android');
    await again.start();
    expect(again.synced).toBe(false);
    expect(open(again)).toBe(true);
  });

  it('a pending purchase (Ask to Buy) unlocks nothing until it is approved', async () => {
    const { ent, mock } = await setup((m) => void (m.behavior = 'pending'));
    expect((await ent.purchase(full)).status).toBe('pending');
    expect(ent.pending.has('pack_star')).toBe(true);
    expect(open(ent)).toBe(false);
    await mock.approvePending();
    expect(open(ent)).toBe(true);
    expect(ent.pending.size).toBe(0);
  });

  it('a refund locks the content again at the next store check; progress itself is never touched', async () => {
    const { ent, mock } = await setup((m) => m.grant(['pack_star']));
    expect(open(ent)).toBe(true);
    await mock.refund('pack_star');
    expect(open(ent)).toBe(false);
  });

  it('restores purchases from the store account (new device, reinstall)', async () => {
    const { mem, mock } = await setup((m) => m.grant(['pack_star']));
    mem.map.delete(ENTITLEMENT_CACHE_KEY);
    mock.behavior = 'offline';
    const fresh = new EntitlementService(mock, catalog, mem.kv, 'android');
    await fresh.start();
    expect(open(fresh)).toBe(false);
    mock.behavior = 'buy';
    expect((await fresh.restore()).status).toBe('restored');
    expect(open(fresh)).toBe(true);
  });

  it('cancel and failures change nothing', async () => {
    const { ent, mock } = await setup();
    for (const b of ['cancel', 'fail', 'offline'] as const) {
      mock.behavior = b;
      expect((await ent.purchase(full)).status).toBe(b === 'cancel' ? 'cancelled' : 'failed');
    }
    expect(open(ent)).toBe(false);
  });

  it('ignores a damaged or hand-edited cache', () => {
    const raw = encodeCache({ active: ['pack_star'], checkedAt: 5 });
    expect(decodeCache(raw)).toEqual({ active: ['pack_star'], checkedAt: 5 });
    const forged = raw.replace('pack_star', 'full_gamf');
    expect(decodeCache(forged)).toBeNull();
    expect(decodeCache('{not json')).toBeNull();
  });

  it('the test store shows a localized price; prices are never formatted from a hard-coded value elsewhere', async () => {
    const { mock } = await setup();
    const [offer] = await mock.offers([full.storeProductIds.android!]);
    expect(offer!.priceString).toMatch(/1,99\s?€/);
  });

  it('chooses the store: mock in the browser, RevenueCat with a key, unavailable without', () => {
    const kv = memory().kv;
    expect(createEntitlements(catalog, { platform: 'web', keys: {} }, kv, () => 'fr').service.kind).toBe('mock');
    expect(createEntitlements(catalog, { platform: 'android', keys: { android: 'goog_x' } }, kv, () => 'fr').service.kind).toBe('native');
    expect(createEntitlements(catalog, { platform: 'ios', keys: {} }, kv, () => 'fr').service).toBeInstanceOf(UnavailablePurchaseService);
    expect(createEntitlements(catalog, { platform: 'ios', forced: 'mock', keys: {} }, kv, () => 'fr').service.kind).toBe('mock');
  });
});

describe('parental gate', () => {
  const words = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];

  it('asks a multiplication from 3 to 9, written in words', () => {
    const random = rng(3);
    for (let i = 0; i < 50; i++) {
      const q = drawQuestion(random);
      expect(q.a).toBeGreaterThanOrEqual(3);
      expect(q.b).toBeLessThanOrEqual(9);
      expect(spell(q, words, 'fois')).toMatch(/^[a-zé]+ fois [a-zé]+$/);
    }
    expect(spell({ a: 7, b: 8 }, words, 'fois')).toBe('sept fois huit');
  });

  it('accepts only the right number in digits', () => {
    const q = { a: 7, b: 8 };
    expect(isCorrect(q, '56')).toBe(true);
    expect(isCorrect(q, ' 56 ')).toBe(true);
    expect(isCorrect(q, '57')).toBe(false);
    expect(isCorrect(q, 'cinquante-six')).toBe(false);
    expect(isCorrect(q, '')).toBe(false);
  });

  it('draws a different question after a wrong answer and closes for 30 s after three', () => {
    let now = 0;
    const guard = new GateGuard(undefined, () => now);
    const q = { a: 3, b: 4 };
    const next = drawQuestion(rng(1), undefined, q);
    expect(next.a * next.b).not.toBe(12);
    expect(guard.answer(q, '1')).toBe(false);
    expect(guard.answer(q, '2')).toBe(false);
    expect(guard.answer(q, '3')).toBe(false);
    expect(guard.wait()).toBe(30_000);
    expect(guard.answer(q, '12')).toBe(false);
    now = 30_001;
    expect(guard.answer(q, '12')).toBe(true);
  });
});

describe('Buzz catalogue without store ids (D22)', () => {
  it('the test store sells a product whose ids are not created yet; a real store cannot', async () => {
    const product = {
      id: 'pack_test',
      kind: 'cosmetic_pack' as const,
      entitlement: 'pack_test',
      storeProductIds: {},
      title: { fr: 'Test', en: 'Test' },
      description: { fr: 'Test', en: 'Test' },
      unlocks: { clothes: ['cap-5'] },
    };
    const catalog = { revenueCat: { offering: 'default' }, links: { privacy: 'https://layjou.com/privacy' }, products: [product] };
    const { kv } = memory();
    const mock = new MockPurchaseService(catalog.products, kv, () => 'fr-FR');
    const ent = new EntitlementService(mock, catalog, kv, 'ios');
    await ent.start();
    expect(ent.productId(product)).toBe('mock.pack_test');
    const [offer] = await mock.offers(['mock.pack_test']);
    expect(offer?.priceString).toBe('—'); // no price in the data: only the store sets it
    expect((await ent.purchase(product)).status).toBe('purchased');
    expect(ent.unlocked('clothes', 'cap-5')).toBe(true);

    const real = new EntitlementService(new UnavailablePurchaseService(), catalog, memory().kv, 'android');
    expect(real.productId(product)).toBeNull();
    expect((await real.purchase(product)).status).toBe('failed');
    expect(real.unlocked('clothes', 'cap-5')).toBe(false);
  });
});
