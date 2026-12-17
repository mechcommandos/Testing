/* Achats intégrés (Google Play Billing / StoreKit 2) via @capgo/native-purchases. Adapté de Layjou Battle. */
import { Capacitor } from '@capacitor/core';
import { Iap } from './config.js';
import { S } from './store.js';

const native = Capacitor.isNativePlatform();
let NP = null, INAPP = 'inapp';
const store = {}; // id -> produit du store (prix localisé)
const listeners = new Set();
const notify = (what) => { for (const fn of listeners) fn(what); };

const purchased = (tx) => tx.purchaseState === undefined || String(tx.purchaseState) === '1' || String(tx.purchaseState).toUpperCase() === 'PURCHASED';

/** Une même transaction n'est jamais livrée deux fois. */
function fresh(tx) {
  const id = tx && tx.transactionId;
  if (!id) return true;
  const seen = S.d.iapTx;
  if (seen.includes(id)) return false;
  seen.push(id);
  if (seen.length > 60) seen.shift();
  return true;
}

function ownsNonConsumable(p) {
  return (p.id === 'lj_remove_ads' && S.d.noAds) || (p.id === 'lj_starter_pack' && S.d.starter);
}

/** Livre le contenu d'un produit (les non-consommables sont idempotents). */
function deliver(id) {
  const p = Iap.byId(id);
  if (!p) return;
  if (p.type === 'nonconsumable' && ownsNonConsumable(p)) return;
  const d = S.d;
  const bonus = Math.round(((p.credits || 0) * (p.bonusPct || 0)) / 100);
  d.credits += (p.credits || 0) + bonus;
  d.coins += p.coins || 0;
  if (p.skin && !S.owns('skin', p.skin)) d.owned.push(`skin:${p.skin}`);
  if (p.ball && !S.owns('ball', p.ball)) d.owned.push(`ball:${p.ball}`);
  if (id === 'lj_remove_ads') d.noAds = true;
  if (id === 'lj_starter_pack') { d.starter = true; d.noAds = true; } // le pack de départ retire aussi les interstitiels
  S.save(true);
  notify('delivered');
}

export const Purchases = {
  native,
  sandbox: !native && Iap.webDemo,
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  async init() {
    if (!native) return;
    try {
      const m = await import('@capgo/native-purchases');
      NP = m.NativePurchases; INAPP = m.PURCHASE_TYPE.INAPP;
      const { isBillingSupported } = await NP.isBillingSupported();
      if (!isBillingSupported) { NP = null; return; }
      const { products } = await NP.getProducts({ productIdentifiers: Iap.products.map((p) => p.id), productType: INAPP });
      for (const p of products || []) store[p.identifier] = p;
      NP.addListener('transactionUpdated', (tx) => { if (tx && Iap.byId(tx.productIdentifier) && purchased(tx) && fresh(tx)) deliver(tx.productIdentifier); });
      await this.restore(true);
      notify('prices');
    } catch (err) { console.warn('[iap] init', err); }
  },

  priceOf(id) { return (store[id] && store[id].priceString) || Iap.byId(id).fallbackPrice; },

  /** @returns {Promise<{ok:boolean, cancelled?:boolean, error?:string}>} */
  async buy(id) {
    const p = Iap.byId(id);
    if (!p) return { ok: false, error: 'unknown' };
    if (p.type === 'nonconsumable' && ownsNonConsumable(p)) return { ok: true };
    if (!native) {
      if (!Iap.webDemo) return { ok: false, error: 'store' };
      const ok = window.confirm(`[DEMO] ${id} — ${p.fallbackPrice}\nSimuler l'achat ? / Simulate purchase?`);
      if (ok) deliver(id);
      return { ok, cancelled: !ok };
    }
    if (!NP) return { ok: false, error: 'store' };
    try {
      const tx = await NP.purchaseProduct({ productIdentifier: id, productType: INAPP, quantity: 1, isConsumable: p.type === 'consumable' });
      if (tx && !purchased(tx)) return { ok: false, error: 'pending' };
      if (!tx || fresh(tx)) deliver(id);
      return { ok: true };
    } catch (err) {
      const msg = String((err && err.message) || err || '');
      return { ok: false, cancelled: /cancel/i.test(msg), error: msg };
    }
  },

  /** Restaure les achats non consommables (obligatoire sur iOS). */
  async restore(silent = false) {
    if (!NP) return 0;
    let n = 0;
    try {
      if (!silent) await NP.restorePurchases();
      const { purchases } = await NP.getPurchases({ productType: INAPP });
      for (const tx of purchases || []) {
        const p = Iap.byId(tx.productIdentifier);
        if (p && p.type === 'nonconsumable' && !ownsNonConsumable(p)) { deliver(p.id); n++; }
      }
    } catch (err) { console.warn('[iap] restore', err); }
    return n;
  },
};
