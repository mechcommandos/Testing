/**
 * Service worker source, written into dist/sw.js at build time with the build's file lists.
 * - The app shell (html, js, css, data) is precached at install: the game starts offline.
 * - Game assets (models, textures, audio) are cached the first time they are fetched (cache
 *   first), so every zone visited once can be replayed offline without a 15 MB first download.
 * - Each cache is named after a hash of its content; outdated caches are deleted on activate.
 */
export function serviceWorkerSource(shellVersion: string, assetVersion: string, shell: string[]): string {
  return `/* Layjou World service worker, build ${shellVersion} / assets ${assetVersion} */
const SHELL = 'layjou-shell-${shellVersion}';
const ASSETS = 'layjou-assets-${assetVersion}';
const PRECACHE = ${JSON.stringify(shell)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== ASSETS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Pages: network first (fresh build when online), cached shell when offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('./index.html', { ignoreSearch: true })));
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(ASSETS).then((c) => c.put(req, copy));
        }
        return res;
      });
    }),
  );
});
`;
}
