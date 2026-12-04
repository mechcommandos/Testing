/**
 * Purchase layer (step 9). The game talks to a PurchaseService only:
 * - NativePurchaseService: RevenueCat on iOS (StoreKit) and Android (Play Billing);
 * - MockPurchaseService: development, tests and the debug APK (no real money);
 * - UnavailablePurchaseService: a native build without store keys. Nothing can be bought,
 *   nothing is unlocked by mistake.
 * Prices always come from the store, already localized; the game never formats a price itself.
 */

/** A product as the store sells it, in the player's currency and language. */
export interface StoreOffer {
  /** Platform product id (com.layjou.world.full_game). */
  productId: string;
  /** Localized price from the store, e.g. "6,99 €" or "$6.99". */
  priceString: string;
}

/** Entitlements active for this store account (non-consumables: owned forever unless refunded). */
export interface EntitlementSnapshot {
  active: string[];
  /** When the store confirmed this list (ms since epoch). */
  checkedAt: number;
}

export type PurchaseResult =
  | { status: 'purchased'; entitlements: EntitlementSnapshot }
  /** Ask to Buy (Apple) or deferred payment (Google): granted later, by an update. */
  | { status: 'pending' }
  | { status: 'cancelled' }
  | { status: 'failed'; reason: 'network' | 'store' | 'not-allowed' | 'unknown'; message?: string };

export type RestoreResult = { status: 'restored'; entitlements: EntitlementSnapshot } | { status: 'failed'; reason: 'network' | 'store' | 'unknown'; message?: string };

export interface PurchaseService {
  /** 'native' (real store), 'mock' (test store) or 'unavailable'. Shown in the store UI. */
  readonly kind: 'native' | 'mock' | 'unavailable';
  init(): Promise<void>;
  /** Localized offers for these platform product ids; products the store doesn't know are left out. */
  offers(productIds: readonly string[]): Promise<StoreOffer[]>;
  purchase(productId: string): Promise<PurchaseResult>;
  restore(): Promise<RestoreResult>;
  /** Latest entitlements from the store (throws when offline: the caller keeps its cache). */
  entitlements(): Promise<EntitlementSnapshot>;
  /** Called when the store changes them by itself: pending purchase approved, refund, Family Sharing. */
  onEntitlementsChanged(listener: (e: EntitlementSnapshot) => void): void;
}

/** A native build with no store configured: the store says so, and nothing unlocks. */
export class UnavailablePurchaseService implements PurchaseService {
  readonly kind = 'unavailable' as const;
  async init(): Promise<void> {}
  async offers(): Promise<StoreOffer[]> {
    return [];
  }
  async purchase(): Promise<PurchaseResult> {
    return { status: 'failed', reason: 'store' };
  }
  async restore(): Promise<RestoreResult> {
    return { status: 'failed', reason: 'store' };
  }
  async entitlements(): Promise<EntitlementSnapshot> {
    throw new Error('store unavailable');
  }
  onEntitlementsChanged(): void {}
}
