import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Galaxy plays its own sound pack in place of 71 pipeline sounds (D38, buzz-feedback.json `replace`).
 * Those files stay in the repository, so removing a line of `replace` brings a sound back, but they
 * are never loaded: the build leaves them out of the app, with their .aac twins.
 */
function leaveOutReplacedSounds(): Plugin {
  const manifests = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? manifests(join(dir, e.name)) : e.name === 'manifest.json' ? [join(dir, e.name)] : []));
  return {
    name: 'leave-out-replaced-sounds',
    apply: 'build',
    closeBundle() {
      const replaced = new Set(Object.keys((JSON.parse(readFileSync('src/data/game/buzz-feedback.json', 'utf8')) as { replace: Record<string, string> }).replace));
      let removed = 0;
      for (const file of manifests('public/assets')) {
        for (const asset of (JSON.parse(readFileSync(file, 'utf8')) as { assets?: Array<{ id: string; path: string }> }).assets ?? []) {
          if (!replaced.has(asset.id) || !asset.path.endsWith('.ogg')) continue;
          for (const path of [asset.path, `${asset.path.slice(0, -4)}.aac`]) {
            const built = join('dist/assets', path);
            if (existsSync(built)) {
              rmSync(built);
              removed += 1;
            }
          }
        }
      }
      console.log(`\n${removed} replaced sound files left out of the build`);
    },
  };
}

// Native apps only (iOS / Android through Capacitor): the web build is for development and tests.
// Relative base: required for the Capacitor WebView.
export default defineConfig({
  base: './',
  plugins: [leaveOutReplacedSounds()],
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
  server: { host: true, port: 5174 },
  preview: { port: 4174 },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
