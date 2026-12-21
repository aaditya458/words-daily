// Keeps Words Daily working offline. Pages: newest first, saved copy if offline.
// Other files have a unique name per version, so a saved copy is always right.
const CACHE = 'words-daily-1';
const save = async (req, res) => {
  if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
  return res;
};
// Save every screen up front, so each works offline even if it was never opened.
const saveScreens = async () => {
  const cache = await caches.open(CACHE);
  for (const page of ['./', './words.html', './widget.html']) {
    const res = await fetch(page);
    if (!res.ok) continue;
    await cache.put(page, res.clone());
    const scripts = [...(await res.text()).matchAll(/<script[^>]* src="([^"]+)"/g)].map((m) => m[1]);
    await cache.addAll(scripts);
  }
};
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(saveScreens());
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const { request: req } = e;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const fresh = () => fetch(req).then((res) => save(req, res));
  const named = /\/(_expo|assets)\//.test(req.url);
  e.respondWith(
    named
      ? caches.match(req).then((hit) => hit || fresh())
      : fresh().catch(async () => (await caches.match(req)) || (await caches.match(self.registration.scope)) || Response.error())
  );
});
