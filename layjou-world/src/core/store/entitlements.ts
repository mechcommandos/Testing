import type { BiomeId, StoreCatalog, StoreProduct } from '../../data/schemas';
import type { KeyValueStore } from '../save';
import type { EntitlementSnapshot, PurchaseResult, PurchaseService, RestoreResult } from './purchases';

export const ENTITLEMENT_CACHE_KEY = 'layjou.entitlements';
const CACHE_VERSION = 1;

/** Content kinds a store product can unlock (store.json > products[].unlocks). */
export type LockKind = 'zones' | 'npcs' | 'furniture' | 'clothes' | 'skins' | 'cabins';

/**
 * Checksum of the cached entitlements. It only detects a damaged or hand-edited cache: a secret
 * inside the app cannot truly sign anything (that would need a server, see docs/PLAN.md D4).
 * The store remains the authority, and the cache is replaced at every successful check.
 */
export function checksum(text: string): string {
  let h = 0x811c9dc5;
  for (const c of `layjou-world:${text}`) {
    h ^= c.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function encodeCache(e: EntitlementSnapshot): string {
  const body = JSON.stringify({ v: CACHE_VERSION, active: [...e.active].sort(), checkedAt: e.checkedAt });
  return JSON.stringify({ body, sum: checksum(body) });
}

export function decodeCache(raw: string | null): EntitlementSnapshot | null {
  if (!raw) return null;
  try {
    const { body, sum } = JSON.parse(raw) as { body: string; sum: string };
    if (typeof body !== 'string' || checksum(body) !== sum) return null;
    const b = JSON.parse(body) as { v: number; active: unknown; checkedAt: unknown };
    if (b.v !== CACHE_VERSION || !Array.isArray(b.active) || !b.active.every((a) => typeof a === 'string') || typeof b.checkedAt !== 'number') return null;
    return { active: b.active as string[], checkedAt: b.checkedAt };
  } catch {
    return null;
  }
}

export type StoreOs = 'ios' | 'android';

/**
 * What the player owns, and therefore what is playable. Starts from the local cache (works
 * offline, survives a crash), then asks the store; any change the store reports (pending purchase
 * approved, refund, Family Sharing) is applied and cached. Demo content is always unlocked.
 */
export class EntitlementService {
  private active = new Set<string>();
  /** Entitlements bought but waiting for approval (Ask to Buy, deferred payment). */
  readonly pending = new Set<string>();
  checkedAt = 0;
  /** True once the store answered at least once this session. */
  synced = false;
  private readonly listeners: Array<() => void> = [];

  constructor(
    readonly service: PurchaseService,
    readonly catalog: StoreCatalog,
    private readonly store: () => Promise<KeyValueStore>,
    readonly os: StoreOs,
  ) {}

  async start(): Promise<void> {
    try {
      const cached = decodeCache((await (await this.store()).get({ key: ENTITLEMENT_CACHE_KEY })).value);
      if (cached) this.set(cached, false);
    } catch {
      // No storage: start locked, the store check below decides.
    }
    try {
      await this.service.init();
    } catch {
      return;
    }
    this.service.onEntitlementsChanged((e) => void this.apply(e));
    await this.refresh();
  }

  /** Asks the store again (at start and when the app comes back to the foreground). Offline: keeps the cache. */
  async refresh(): Promise<boolean> {
    try {
      await this.apply(await this.service.entitlements());
      return true;
    } catch {
      return false;
    }
  }

  private set(e: EntitlementSnapshot, fromStore: boolean): void {
    const before = [...this.active].sort().join();
    this.active = new Set(e.active);
    this.checkedAt = e.checkedAt;
    if (fromStore) this.synced = true;
    for (const a of this.active) this.pending.delete(a);
    if ([...this.active].sort().join() !== before) for (const l of this.listeners) l();
  }

  private async apply(e: EntitlementSnapshot): Promise<void> {
    this.set(e, true);
    try {
      await (await this.store()).set({ key: ENTITLEMENT_CACHE_KEY, value: encodeCache(e) });
    } catch {
      // Not cached: the next start asks the store again.
    }
  }

  onChange(listener: () => void): void {
    this.listeners.push(listener);
  }

  productId(p: StoreProduct): string {
    return p.storeProductIds[this.os];
  }

  async purchase(p: StoreProduct): Promise<PurchaseResult> {
    const r = await this.service.purchase(this.productId(p));
    if (r.status === 'purchased') await this.apply(r.entitlements);
    if (r.status === 'pending') {
      this.pending.add(p.entitlement);
      for (const l of this.listeners) l();
    }
    return r;
  }

  async restore(): Promise<RestoreResult> {
    const r = await this.service.restore();
    if (r.status === 'restored') await this.apply(r.entitlements);
    return r;
  }

  owns(entitlement: string): boolean {
    return this.active.has(entitlement);
  }

  ownsProduct(p: StoreProduct): boolean {
    return this.owns(p.entitlement);
  }

  /** Products that unlock this content (empty when it belongs to no product: free). */
  productsFor(kind: LockKind, id: string): StoreProduct[] {
    return this.catalog.products.filter((p) => ((p.unlocks as Partial<Record<LockKind, string[]>>)[kind] ?? []).includes(id));
  }

  /**
   * Zones and friends are locked unless they are in the demo or owned. Other content (furniture,
   * clothes…) is free unless a product sells it.
   */
  unlocked(kind: LockKind, id: string): boolean {
    if (kind === 'zones' && this.catalog.demo.zones.includes(id as BiomeId)) return true;
    if (kind === 'npcs' && this.catalog.demo.npcs.includes(id)) return true;
    const sellers = this.productsFor(kind, id);
    if (!sellers.length) return kind !== 'zones' && kind !== 'npcs';
    return sellers.some((p) => this.owns(p.entitlement));
  }

  zoneUnlocked(zone: string): boolean {
    return this.unlocked('zones', zone);
  }

  /** The full game product (store.json requires exactly one). */
  get fullGame(): StoreProduct {
    return this.catalog.products.find((p) => p.kind === 'full_game')!;
  }
}
