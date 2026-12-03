import { defineConfig, type Plugin } from 'vitest/config';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { serviceWorkerSource } from './tools/pwa/serviceWorker';

/** Writes dist/sw.js once the bundle is on disk: precaches the shell, caches assets on first use. */
function pwa(): Plugin {
  return {
    name: 'layjou-pwa',
    apply: 'build',
    closeBundle() {
      const out = 'dist';
      const files: string[] = [];
      const walk = (dir: string) => {
        for (const f of readdirSync(dir)) {
          const p = join(dir, f);
          if (statSync(p).isDirectory()) walk(p);
          else files.push(relative(out, p).split('\\').join('/'));
        }
      };
      walk(out);
      // Shell = code, styles, data and the PWA files; models/textures/audio are cached lazily.
      const shell = files.filter((f) => f !== 'sw.js' && (/\.(html|js|css|json|webmanifest)$/.test(f) || /^icons\//.test(f))).map((f) => `./${f}`);
      // Content hashes: the shell cache changes with any code or data change; the (big) asset cache
      // only when a model, texture or sound changes, so an update does not re-download 15 MB.
      const shellHash = createHash('sha256');
      const assetHash = createHash('sha256');
      for (const f of files.sort()) {
        if (f === 'sw.js') continue;
        (shell.includes(`./${f}`) ? shellHash : assetHash).update(f).update(readFileSync(join(out, f)));
      }
      writeFileSync(join(out, 'sw.js'), serviceWorkerSource(shellHash.digest('hex').slice(0, 10), assetHash.digest('hex').slice(0, 10), ['./', ...shell]));
    },
  };
}

// Relative base: required for the Capacitor WebView and for hosting under a sub-path of layjou.com.
export default defineConfig({
  base: './',
  plugins: [pwa()],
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
