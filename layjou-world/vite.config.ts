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
      const hash = createHash('sha256');
      // Content hash of every file: any change (even an unhashed data file) ships a new cache.
      for (const f of files.sort()) if (f !== 'sw.js') hash.update(f).update(readFileSync(join(out, f)));
      const version = hash.digest('hex').slice(0, 10);
      writeFileSync(join(out, 'sw.js'), serviceWorkerSource(version, ['./', ...shell]));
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
