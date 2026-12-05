import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  // Generous: the CI machine draws with a software renderer, a few frames per second.
  timeout: 180_000,
  use: {
    baseURL: 'http://localhost:4174',
    // The service worker caches the build; only the PWA test turns it on.
    serviceWorkers: 'block',
    launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'npx vite preview --port 4174 --strictPort',
    port: 4174,
    reuseExistingServer: true,
  },
});
