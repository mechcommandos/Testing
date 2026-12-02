// Layjou Bubble — rewarded ads through @capacitor-community/admob.
// In a plain browser (no native shell) a short simulated ad is shown so the flow can be tested.

const cfg = window.LAYJOU_CONFIG.admob;
const cap = window.capacitorExports;
const native = !!(cap && cap.Capacitor.isNativePlatform());
const AdMob = native ? cap.registerPlugin('AdMob') : null;
const platform = native ? cap.Capacitor.getPlatform() : 'web';
const testAds = platform === 'ios' ? false : cfg.testing;
let interAllowed = false;
let interLoaded = false, interGames = 0, interSince = 0, interLast = Date.now();
function preloadInter() {
  const I = cfg.interstitial;
  if (platform !== 'ios' || !interAllowed || !AdMob || !I || !I.enabled || interLoaded) return;
  AdMob.prepareInterstitial({ adId: I[platform], isTesting: testAds }).then(() => { interLoaded = true; }).catch((e) => console.warn('[ads] interstitiel', e));
}
/** Avant chaque niveau : affiche parfois un interstitiel et attend sa fermeture. */
export async function maybeInterstitial() {
  const I = cfg.interstitial;
  interGames++; interSince++;
  if (platform !== 'ios' || !interAllowed || !AdMob || !I || !I.enabled) return;
  if (!interLoaded) { preloadInter(); return; }
  if (interGames <= I.skipFirstGames || interSince < I.everyNGames || Date.now() - interLast < I.minSecondsBetween * 1000) return;
  await new Promise((resolve) => {
    const hs = [];
    const done = () => { hs.forEach((h) => Promise.resolve(h).then((x) => x && x.remove && x.remove())); interLoaded = false; interSince = 0; interLast = Date.now(); preloadInter(); resolve(); };
    hs.push(AdMob.addListener('interstitialAdDismissed', done), AdMob.addListener('interstitialAdFailedToShow', done));
    AdMob.showInterstitial().catch(done);
  });
}

const adId = cfg.rewarded[platform];

let ready = false;
let loading = null;

function preload() {
  if (!AdMob || ready) return Promise.resolve(ready);
  if (!loading) {
    loading = AdMob.prepareRewardVideoAd({ adId, isTesting: testAds })
      .then(() => { ready = true; })
      .catch((e) => { console.warn('[ads] load failed', e); ready = false; })
      .then(() => { loading = null; return ready; });
  }
  return loading;
}

export async function initAds() {
  if (!AdMob) return;
  try {
    await AdMob.initialize({ initializeForTesting: testAds });
    // GDPR / UMP consent (shows Google's form where it is required).
    try {
      let info = await AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === 'REQUIRED') info = await AdMob.showConsentForm();
      interAllowed = info?.canRequestAds === true;
    } catch (e) { console.warn('[ads] consent', e); }
    // iOS App Tracking Transparency prompt.
    if (platform === 'ios') { try { await AdMob.requestTrackingAuthorization(); } catch (e) { /* ignore */ } }
    preload();
    preloadInter();
  } catch (e) {
    console.warn('[ads] init failed', e);
  }
}

/**
 * Shows a rewarded ad.
 * @returns {Promise<'rewarded'|'skipped'|'unavailable'>}
 */
export async function showRewarded(texts) {
  if (!AdMob) return simulate(texts);
  if (!(await preload())) return 'unavailable';
  ready = false;
  let rewarded = false;
  const handles = [];
  const closed = new Promise((resolve) => {
    handles.push(AdMob.addListener('onRewardedVideoAdReward', () => { rewarded = true; }));
    handles.push(AdMob.addListener('onRewardedVideoAdDismissed', () => resolve(true)));
    handles.push(AdMob.addListener('onRewardedVideoAdFailedToShow', () => resolve(false)));
  });
  let shown;
  try {
    AdMob.showRewardVideoAd().then(() => { rewarded = true; }).catch(() => {});
    shown = await closed;
  } finally {
    for (const h of handles) Promise.resolve(h).then((x) => x && x.remove && x.remove());
    preload(); // get the next one ready
  }
  if (!shown) return 'unavailable';
  return rewarded ? 'rewarded' : 'skipped';
}

function simulate(texts) {
  return new Promise((resolve) => {
    const el = document.getElementById('fakeAd');
    const count = document.getElementById('fakeAdCount');
    document.getElementById('fakeAdText').textContent = texts.fakeAd;
    let n = 3;
    count.textContent = n;
    el.classList.add('show');
    const timer = setInterval(() => {
      n--;
      count.textContent = n;
      if (n <= 0) {
        clearInterval(timer);
        el.classList.remove('show');
        resolve('rewarded');
      }
    }, 800);
  });
}
