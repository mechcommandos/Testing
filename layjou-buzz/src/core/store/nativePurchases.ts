import type { CustomerInfo, PurchasesStoreProduct } from '@revenuecat/purchases-capacitor';
import type { EntitlementSnapshot, PurchaseResult, PurchaseService, RestoreResult, StoreOffer } from './purchases';

type Plugin = typeof import('@revenuecat/purchases-capacitor');

/** RevenueCat error codes used here (PURCHASES_ERROR_CODE, purchases-typescript-internal). */
const CANCELLED = '1';
const NOT_ALLOWED = '3';
const NETWORK = '10';
const PAYMENT_PENDING = '20';
const OFFLINE = '35';

function snapshot(info: CustomerInfo, now: number): EntitlementSnapshot {
  return { active: Object.values(info.entitlements.active).filter((e) => e.isActive).map((e) => e.identifier), checkedAt: now };
}

function code(e: unknown): string {
  return e && typeof e === 'object' && 'code' in e ? String((e as { code: unknown }).code) : '';
}

function message(e: unknown): string | undefined {
  return e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : undefined;
}

/**
 * RevenueCat → StoreKit (iOS) / Play Billing (Android). No account: RevenueCat uses an anonymous
 * id, so purchases belong to the Apple or Google account of the device (restore brings them back
 * on a new device of the same store; there is no iOS ↔ Android sync).
 */
export class NativePurchaseService implements PurchaseService {
  readonly kind = 'native' as const;
  private rc: Plugin | null = null;
  private readonly products = new Map<string, PurchasesStoreProduct>();
  private readonly listeners: Array<(e: EntitlementSnapshot) => void> = [];

  constructor(
    private readonly apiKey: string,
    private readonly now: () => number = Date.now,
  ) {}

  private plugin(): Plugin {
    if (!this.rc) throw new Error('store not initialized');
    return this.rc;
  }

  async init(): Promise<void> {
    const rc = await import('@revenuecat/purchases-capacitor');
    // Plugin proxies answer "then": keep the module, never return the proxy from an async function.
    this.rc = rc;
    await rc.Purchases.configure({ apiKey: this.apiKey, diagnosticsEnabled: false, automaticDeviceIdentifierCollectionEnabled: false });
    await rc.Purchases.addCustomerInfoUpdateListener((info) => {
      const e = snapshot(info, this.now());
      for (const l of this.listeners) l(e);
    });
  }

  async offers(productIds: readonly string[]): Promise<StoreOffer[]> {
    const rc = this.plugin();
    const { products } = await rc.Purchases.getProducts({ productIdentifiers: [...productIds], type: rc.PRODUCT_CATEGORY.NON_SUBSCRIPTION });
    for (const p of products) this.products.set(p.identifier, p);
    return products.map((p) => ({ productId: p.identifier, priceString: p.priceString }));
  }

  async purchase(productId: string): Promise<PurchaseResult> {
    const rc = this.plugin();
    try {
      if (!this.products.has(productId)) await this.offers([productId]);
      const product = this.products.get(productId);
      if (!product) return { status: 'failed', reason: 'store', message: `unknown product ${productId}` };
      const r = await rc.Purchases.purchaseStoreProduct({ product });
      return { status: 'purchased', entitlements: snapshot(r.customerInfo, this.now()) };
    } catch (e) {
      switch (code(e)) {
        case CANCELLED:
          return { status: 'cancelled' };
        case PAYMENT_PENDING:
          return { status: 'pending' };
        case NETWORK:
        case OFFLINE:
          return { status: 'failed', reason: 'network', message: message(e) };
        case NOT_ALLOWED:
          return { status: 'failed', reason: 'not-allowed', message: message(e) };
        default:
          return { status: 'failed', reason: 'unknown', message: message(e) };
      }
    }
  }

  async restore(): Promise<RestoreResult> {
    try {
      const { customerInfo } = await this.plugin().Purchases.restorePurchases();
      return { status: 'restored', entitlements: snapshot(customerInfo, this.now()) };
    } catch (e) {
      const c = code(e);
      return { status: 'failed', reason: c === NETWORK || c === OFFLINE ? 'network' : 'store', message: message(e) };
    }
  }

  async entitlements(): Promise<EntitlementSnapshot> {
    const { customerInfo } = await this.plugin().Purchases.getCustomerInfo();
    return snapshot(customerInfo, this.now());
  }

  onEntitlementsChanged(listener: (e: EntitlementSnapshot) => void): void {
    this.listeners.push(listener);
  }
}
