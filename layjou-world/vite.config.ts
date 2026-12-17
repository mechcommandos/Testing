import { rmSync } from 'node:fs';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * The first sound files (public/assets/audio, 106 files, 8.9 MB) are no longer played: every sound of the
 * game is made by the sound engine (src/data/sound.json). They stay in the repository, with the manifest
 * and the ids the game data uses (pipeline files), but are left out of the build that goes into the apps.
 * To go back to the old sound (`"enabled": false` in sound.json), build with LAYJOU_KEEP_SOUND_FILES=1.
 */
const leaveOutOldSounds = (): Plugin => ({
  name: 'layjou-leave-out-old-sounds',
  apply: 'build',
  closeBundle() {
    if (process.env.LAYJOU_KEEP_SOUND_FILES === '1') return;
    rmSync('dist/assets/audio', { recursive: true, force: true });
  },
});

// Native apps only (iOS / Android through Capacitor): the web build is for development and tests,
// it is not published (no service worker, no public hosting).
// Relative base: required for the Capacitor WebView.
export default defineConfig({
  base: './',
  plugins: [leaveOutOldSounds()],
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2500,
    rollupOptions: {
      output: {
        manualChunks: (id) => (id.includes('node_modules/@babylonjs') ? 'babylon' : undefined),
      },
    },
  },
  server: { host: true, port: 5173 },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
