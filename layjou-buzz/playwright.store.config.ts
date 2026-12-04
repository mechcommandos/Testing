import { defineConfig } from '@playwright/test';

/**
 * Step 11 (from Layjou World): store screenshots (`npm run store:screenshots`, after `npm run build`). Each scene is
 * shot at the sizes App Store Connect and Google Play ask for, with the touch controls of a phone.
 * STORE_LANG=en for the English listing (French by default).
 */
const lang = process.env.STORE_LANG ?? 'fr';
const formats = [
  // Google Play phone (16:9, 1920×1080).
  { name: 'play', viewport: { width: 960, height: 540 }, deviceScaleFactor: 2 },
  // App Store iPhone with Dynamic Island, medium display: the required size (2622×1206).
  { name: 'iphone-6.3', viewport: { width: 874, height: 402 }, deviceScaleFactor: 3 },
  // App Store iPhone with Dynamic Island, large display (2868×1320).
  { name: 'iphone-6.9', viewport: { width: 956, height: 440 }, deviceScaleFactor: 3 },
  // App Store iPad 13" (2752×2064).
  { name: 'ipad-13', viewport: { width: 1376, height: 1032 }, deviceScaleFactor: 2 },
];

export default defineConfig({
  testDir: 'tests/store',
  timeout: 240_000,
  workers: 1,
  projects: formats.map((f) => ({
    name: f.name,
    use: { viewport: f.viewport, deviceScaleFactor: f.deviceScaleFactor, hasTouch: true, isMobile: true, locale: lang === 'fr' ? 'fr-FR' : 'en-US' },
  })),
  use: {
    baseURL: 'http://localhost:4175',
    launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'npx vite preview --port 4175 --strictPort',
    port: 4175,
    reuseExistingServer: true,
  },
});
