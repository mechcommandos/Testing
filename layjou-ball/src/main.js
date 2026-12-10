/* LayJou Ball — point d'entrée (version Capacitor du jeu Flutter). */
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import './styles.css';
import { Capacitor } from '@capacitor/core';
import { S } from './core/store.js';
import { Flow } from './core/retention.js';
import { Lang } from './core/i18n.js';
import { Ads } from './core/ads.js';
import { Purchases } from './core/iap.js';
import { Sfx } from './core/sfx.js';
import { Haptic } from './core/haptics.js';
import { App } from './ui/app.js';
import { pauseGame } from './game/game.js';

const native = Capacitor.isNativePlatform();

async function nativeInit() {
  if (!native) {
    document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseGame(); Sfx.mute(true); } else Sfx.mute(false); });
    return;
  }
  try { const { StatusBar, Style } = await import('@capacitor/status-bar'); await StatusBar.setStyle({ style: Style.Dark }); } catch { /* plugin absent */ }
  try {
    const { App: CapApp } = await import('@capacitor/app');
    CapApp.addListener('pause', () => { pauseGame(); Sfx.mute(true); S.save(true); });
    CapApp.addListener('resume', () => Sfx.mute(false));
    CapApp.addListener('backButton', () => {
      const pop = document.querySelector('.pop-wrap:not(.out)');
      if (pop) { pop.querySelector('.pop-x')?.click(); return; }
      if (!pauseGame()) CapApp.minimizeApp().catch(() => {});
    });
  } catch { /* plugin absent */ }
}

async function boot() {
  await S.load();
  if (S.d.lang) Lang.fr = S.d.lang === 'fr';
  Flow.sessionStart();
  Haptic.setEnabled(() => S.d.haptics !== false);
  // l'audio ne peut démarrer qu'après un premier geste du joueur
  window.addEventListener('pointerdown', () => Sfx.unlock(), { capture: true, passive: true });
  Ads.setHooks({ before: () => Sfx.mute(true), after: () => Sfx.mute(false) });
  App.init();
  await nativeInit();
  if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
  if (native) { try { const { SplashScreen } = await import('@capacitor/splash-screen'); await SplashScreen.hide({ fadeOutDuration: 250 }); } catch { /* plugin absent */ } }
  document.dispatchEvent(new Event('layjou:ready'));
  App.welcome();
  // services en arrière-plan : ne bloquent jamais l'entrée dans le jeu
  Ads.init();
  Purchases.init().then(() => { if (App.tab === 'shop') App.render(); });
  Purchases.onChange(() => App.render());
}

boot().catch((err) => {
  console.error('[boot]', err);
  if (native) void import('@capacitor/splash-screen').then(({ SplashScreen }) => SplashScreen.hide()).catch(() => {});
  document.dispatchEvent(new Event('layjou:ready'));
});
