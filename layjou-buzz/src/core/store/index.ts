import type { StoreCatalog } from '../../data/schemas';
import type { KeyValueStore } from '../save';
import { EntitlementService, type StoreOs } from './entitlements';
import { MockPurchaseService } from './mockPurchases';
import { NativePurchaseService } from './nativePurchases';
import { UnavailablePurchaseService, type PurchaseService } from './purchases';

export { EntitlementService } from './entitlements';
export { MockPurchaseService } from './mockPurchases';
export type { PurchaseResult, RestoreResult, StoreOffer, PurchaseService } from './purchases';

export interface StoreEnvironment {
  /** 'ios' | 'android' on a device, 'web' in the browser (development and tests only). */
  platform: string;
  /** VITE_STORE: 'mock' forces the test store (debug APK, e2e). */
  forced?: string;
  /** Public RevenueCat SDK keys (VITE_REVENUECAT_IOS_KEY / VITE_REVENUECAT_ANDROID_KEY). */
  keys: { ios?: string; android?: string };
}

/**
 * Picks the purchase service:
 * - forced 'mock', or the browser → test store (no real payment);
 * - a device with its RevenueCat key → the real store;
 * - a device without a key → unavailable (nothing to buy, nothing unlocked by mistake).
 */
export function createEntitlements(
  catalog: StoreCatalog,
  env: StoreEnvironment,
  store: () => Promise<KeyValueStore>,
  locale: () => string,
): EntitlementService {
  const os: StoreOs = env.platform === 'ios' ? 'ios' : 'android';
  let service: PurchaseService;
  if (env.forced === 'mock' || (env.platform !== 'ios' && env.platform !== 'android')) service = new MockPurchaseService(catalog.products, store, locale);
  else {
    const key = env.keys[os];
    service = key ? new NativePurchaseService(key) : new UnavailablePurchaseService();
  }
  return new EntitlementService(service, catalog, store, os);
}
