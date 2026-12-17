/* AdMob : vidéos récompensées (toujours choisies par le joueur) et interstitiels rares (Flow Engine).
   Sur le navigateur : publicité simulée pour tester tous les parcours. Adapté de Layjou Battle. */
import { Capacitor } from '@capacitor/core';
import { AdIds, AppConfig } from './config.js';
import { S } from './store.js';
import { Flow } from './retention.js';

const native = Capacitor.isNativePlatform();
const platform = Capacitor.getPlatform();
let AdMob = null, RewardEv = null, InterEv = null;
let rewardedReady = false, rewardedLoading = false, interReady = false, interLoading = false;
let privacyRequired = false;
let hooks = { before() {}, after() {} };

const unit = (kind) => (AdIds[platform] || AdIds.android)[kind];
const opts = (kind) => ({ adId: unit(kind), isTesting: AdIds.useTestAds, npa: AppConfig.childDirected, immersiveMode: true });

async function loadRewarded() {
  if (!AdMob || rewardedReady || rewardedLoading) return;
  rewardedLoading = true;
  try { await AdMob.prepareRewardVideoAd(opts('rewarded')); rewardedReady = true; } catch { rewardedReady = false; }
  rewardedLoading = false;
}
async function loadInterstitial() {
  if (!AdMob || interReady || interLoading || S.d.noAds) return;
  interLoading = true;
  try { await AdMob.prepareInterstitial(opts('interstitial')); interReady = true; } catch { interReady = false; }
  interLoading = false;
}

function fakeAd(label, seconds = 3) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'fake-ad';
    el.innerHTML = `<div class="fake-ad-box"><div class="fake-ad-tag">AD · DEMO</div><div class="fake-ad-title">${label}</div><div class="fake-ad-bar"><i></i></div><button class="fake-ad-skip" disabled>${seconds}</button></div>`;
    document.body.appendChild(el);
    const btn = el.querySelector('button'), bar = el.querySelector('i');
    requestAnimationFrame(() => { bar.style.transition = `width ${seconds}s linear`; bar.style.width = '100%'; });
    let left = seconds;
    const iv = setInterval(() => { left--; if (left <= 0) { clearInterval(iv); btn.disabled = false; btn.textContent = '✕'; } else btn.textContent = String(left); }, 1000);
    btn.addEventListener('click', () => { el.remove(); resolve(true); });
  });
}

export const Ads = {
  native,
  /** Les vidéos sont proposées partout (simulées sur le web). */
  supported: true,
  setHooks(h) { hooks = { ...hooks, ...h }; },

  async init() {
    if (!native) return;
    try {
      const m = await import('@capacitor-community/admob');
      AdMob = m.AdMob; RewardEv = m.RewardAdPluginEvents; InterEv = m.InterstitialAdPluginEvents;
      await AdMob.initialize({ initializeForTesting: AdIds.useTestAds, tagForChildDirectedTreatment: AppConfig.childDirected, tagForUnderAgeOfConsent: AppConfig.childDirected });
      // Consentement RGPD (Google UMP) : formulaire affiché seulement si la loi l'exige
      try {
        const info = await AdMob.requestConsentInfo({ tagForUnderAgeOfConsent: AppConfig.childDirected });
        if (info.isConsentFormAvailable && info.status === m.AdmobConsentStatus.REQUIRED) await AdMob.showConsentForm();
        const after = await AdMob.requestConsentInfo({});
        privacyRequired = after.privacyOptionsRequirementStatus === 'REQUIRED';
        if (after.canRequestAds === false) { AdMob = null; return; }
      } catch { /* pas de formulaire configuré dans AdMob */ }
      AdMob.addListener(RewardEv.FailedToLoad, () => { rewardedReady = false; setTimeout(loadRewarded, 20000); });
      AdMob.addListener(InterEv.FailedToLoad, () => { interReady = false; });
      loadRewarded();
      loadInterstitial();
    } catch (err) { console.warn('[ads] init', err); AdMob = null; }
  },

  privacyOptionsRequired() { return native && privacyRequired; },
  async showPrivacyOptions() { try { if (AdMob) await AdMob.showPrivacyOptionsForm(); } catch { /* non requis */ } },

  /** Vidéo récompensée : true seulement si la récompense est acquise. */
  async showRewarded(label = 'Rewarded video') {
    hooks.before();
    let ok = false;
    try {
      if (!native) ok = await fakeAd(label);
      else if (AdMob) {
        if (!rewardedReady) await loadRewarded();
        if (rewardedReady) {
          ok = await new Promise((resolve) => {
            let earned = false, settled = false;
            const subs = [];
            const done = (v) => { if (settled) return; settled = true; subs.forEach((s) => s.then((h) => h.remove()).catch(() => {})); resolve(v); };
            subs.push(AdMob.addListener(RewardEv.Rewarded, () => { earned = true; }));
            subs.push(AdMob.addListener(RewardEv.Dismissed, () => setTimeout(() => done(earned), 120)));
            subs.push(AdMob.addListener(RewardEv.FailedToShow, () => done(false)));
            AdMob.showRewardVideoAd().then(() => { earned = true; }).catch(() => done(earned));
            setTimeout(() => done(earned), 120000);
          });
          rewardedReady = false;
        }
      }
    } catch { ok = false; }
    hooks.after();
    loadRewarded();
    return ok;
  },

  /** Interstitiel entre deux parties, seulement si le Flow Engine l'autorise. */
  async maybeInterstitial() {
    if (!AdMob || !Flow.shouldShowInterstitial()) return;
    if (!interReady) { loadInterstitial(); return; }
    Flow.markInterstitial();
    hooks.before();
    try {
      await new Promise((resolve) => {
        let settled = false;
        const subs = [];
        const done = () => { if (settled) return; settled = true; subs.forEach((s) => s.then((h) => h.remove()).catch(() => {})); resolve(); };
        subs.push(AdMob.addListener(InterEv.Dismissed, done));
        subs.push(AdMob.addListener(InterEv.FailedToShow, done));
        AdMob.showInterstitial().catch(done);
        setTimeout(done, 90000);
      });
    } catch { /* pub indisponible */ }
    interReady = false;
    hooks.after();
    loadInterstitial();
  },
};
