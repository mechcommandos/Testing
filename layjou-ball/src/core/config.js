/* LayJou Ball — configuration centrale (reprise de lib/core/config.dart). */

export const AppConfig = {
  appName: 'LayJou Ball',
  version: '1.0.0',
  /** Public enfant (programme Familles / COPPA) : publicités non personnalisées. */
  childDirected: false,
};

export const AdIds = {
  /** Annonces de test Google en développement et en mode démo (`vite --mode demo`). */
  useTestAds: import.meta.env.MODE !== 'production',
  // Compte AdMob Layjou (pub-6003645213510535)
  android: { rewarded: 'ca-app-pub-6003645213510535/9619782138', interstitial: 'ca-app-pub-6003645213510535/8833314079' },
  ios: { rewarded: 'ca-app-pub-6003645213510535/4992949442', interstitial: 'ca-app-pub-6003645213510535/2028533893' },
  /** Interstitiels rares : jamais avant 4 parties, 1 toutes les 3 au plus, 150 s d'écart, jamais après 2 défaites. */
  interSkipFirstRuns: 4,
  interEveryNRuns: 3,
  interMinSeconds: 150,
  /** Vidéos « crédits gratuits » par jour. */
  freeCreditsPerDay: 5,
  freeCreditsAmount: 8,
};

export const Iap = {
  /** Mode navigateur : achats simulés (confirmation explicite), jamais dans l'application. */
  webDemo: true,
  products: [
    { id: 'lj_credits_80', type: 'consumable', credits: 80, fallbackPrice: '0,99 €' },
    { id: 'lj_credits_450', type: 'consumable', credits: 450, bonusPct: 12, fallbackPrice: '4,99 €' },
    { id: 'lj_credits_1000', type: 'consumable', credits: 1000, bonusPct: 25, fallbackPrice: '9,99 €', tag: 'popular' },
    { id: 'lj_credits_2200', type: 'consumable', credits: 2200, bonusPct: 38, fallbackPrice: '19,99 €' },
    { id: 'lj_credits_6000', type: 'consumable', credits: 6000, bonusPct: 50, fallbackPrice: '49,99 €', tag: 'best' },
    { id: 'lj_starter_pack', type: 'nonconsumable', credits: 300, coins: 5000, skin: 'galaxy', ball: 'laser', fallbackPrice: '2,99 €' },
    { id: 'lj_remove_ads', type: 'nonconsumable', fallbackPrice: '3,99 €' },
  ],
  byId(id) { return this.products.find((p) => p.id === id); },
};

export const Economy = {
  startCoins: 300,
  startCredits: 30,
  /** Reprise payante après un K.O. (1re, 2e, 3e fois dans la même partie). */
  reviveCosts: [25, 50, 100],
  /** Relance des 3 compétences proposées contre des crédits (sinon : vidéo). */
  rerollCost: 10,
  coinPacks: [{ coins: 2500, credits: 40 }, { coins: 8000, credits: 110 }, { coins: 25000, credits: 300 }],
  freeChestHours: 3,
};
