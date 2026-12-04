import type { StoreProduct } from '../../data/schemas';
import type { KeyValueStore } from '../save';
import type { EntitlementSnapshot, PurchaseResult, PurchaseService, RestoreResult, StoreOffer } from './purchases';

export const MOCK_STORE_KEY = 'layjou.mockstore';

/** Test-store id of a product whose platform ids are not created yet. */
export function mockProductId(p: StoreProduct): string {
  return `mock.${p.id}`;
}

/** What the next purchase does, to rehearse every case without a real store. */
export type MockBehavior = 'buy' | 'pending' | 'cancel' | 'fail' | 'offline';

interface MockState {
  owned: string[];
  pending: string[];
}

/**
 * Test store for development, Playwright and the debug APK. It plays the store's part: it owns
 * the purchases (kept across reloads like a real store account), formats prices in the device
 * locale from the catalogue's EUR target, and can simulate Ask to Buy, refunds and network loss.
 */
export class MockPurchaseService implements PurchaseService {
  readonly kind = 'mock' as const;
  behavior: MockBehavior = 'buy';
  private state: MockState = { owned: [], pending: [] };
  private readonly listeners: Array<(e: EntitlementSnapshot) => void> = [];

  constructor(
    private readonly products: readonly StoreProduct[],
    private readonly store: () => Promise<KeyValueStore>,
    private readonly locale: () => string,
    private readonly now: () => number = Date.now,
  ) {}

  async init(): Promise<void> {
    try {
      const raw = (await (await this.store()).get({ key: MOCK_STORE_KEY })).value;
      const s = raw ? (JSON.parse(raw) as Partial<MockState>) : {};
      this.state = { owned: Array.isArray(s.owned) ? s.owned : [], pending: Array.isArray(s.pending) ? s.pending : [] };
    } catch {
      this.state = { owned: [], pending: [] };
    }
  }

  private async persist(): Promise<void> {
    await (await this.store()).set({ key: MOCK_STORE_KEY, value: JSON.stringify(this.state) });
  }

  private byProduct(productId: string): StoreProduct | undefined {
    return this.products.find((p) => p.storeProductIds.ios === productId || p.storeProductIds.android === productId || mockProductId(p) === productId);
  }

  private snapshot(): EntitlementSnapshot {
    return { active: [...this.state.owned], checkedAt: this.now() };
  }

  private changed(): void {
    const e = this.snapshot();
    for (const l of this.listeners) l(e);
  }

  async offers(productIds: readonly string[]): Promise<StoreOffer[]> {
    if (this.behavior === 'offline') throw new Error('offline');
    return productIds.flatMap((id) => {
      const p = this.byProduct(id);
      if (!p) return [];
      // Without a target price (Buzz: prices are set in the stores only) the test store shows a dash.
      const priceString = p.targetPrice ? new Intl.NumberFormat(this.locale(), { style: 'currency', currency: p.targetPrice.currency }).format(p.targetPrice.amount) : '—';
      return [{ productId: id, priceString }];
    });
  }

  async purchase(productId: string): Promise<PurchaseResult> {
    const p = this.byProduct(productId);
    if (!p) return { status: 'failed', reason: 'store', message: `unknown product ${productId}` };
    switch (this.behavior) {
      case 'cancel':
        return { status: 'cancelled' };
      case 'fail':
        return { status: 'failed', reason: 'store' };
      case 'offline':
        return { status: 'failed', reason: 'network' };
      case 'pending':
        if (!this.state.pending.includes(p.entitlement)) this.state.pending.push(p.entitlement);
        await this.persist();
        return { status: 'pending' };
      case 'buy':
        if (!this.state.owned.includes(p.entitlement)) this.state.owned.push(p.entitlement);
        await this.persist();
        this.changed();
        return { status: 'purchased', entitlements: this.snapshot() };
    }
  }

  async restore(): Promise<RestoreResult> {
    if (this.behavior === 'offline') return { status: 'failed', reason: 'network' };
    return { status: 'restored', entitlements: this.snapshot() };
  }

  async entitlements(): Promise<EntitlementSnapshot> {
    if (this.behavior === 'offline') throw new Error('offline');
    return this.snapshot();
  }

  onEntitlementsChanged(listener: (e: EntitlementSnapshot) => void): void {
    this.listeners.push(listener);
  }

  // ----- test controls (dev hooks, e2e) -----
  /** A parent approved the pending purchase (Ask to Buy), or the deferred payment went through. */
  async approvePending(): Promise<void> {
    this.state.owned.push(...this.state.pending.filter((e) => !this.state.owned.includes(e)));
    this.state.pending = [];
    await this.persist();
    this.changed();
  }

  /** The store refunded a purchase: the entitlement goes away at the next check. */
  async refund(entitlement: string): Promise<void> {
    this.state.owned = this.state.owned.filter((e) => e !== entitlement);
    await this.persist();
    this.changed();
  }

  /** Starts the test store account with these entitlements (e2e: `?owned=full_game`). */
  async grant(entitlements: readonly string[]): Promise<void> {
    for (const e of entitlements) if (!this.state.owned.includes(e)) this.state.owned.push(e);
    await this.persist();
  }
}
