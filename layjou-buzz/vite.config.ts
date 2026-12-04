import { defineConfig } from 'vitest/config';

// Native apps only (iOS / Android through Capacitor): the web build is for development and tests.
// Relative base: required for the Capacitor WebView.
export default defineConfig({
  base: './',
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
