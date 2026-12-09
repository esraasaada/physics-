const version = 'physics-pages-1';
const core = ['./', './app.js', './physics.js', './content.js', './style.css', './manifest.webmanifest', './assets/mark.svg'];
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(version);
  await cache.addAll(core);
  await Promise.allSettled(['./assets/hero.webp','./assets/station-0.webp','./assets/station-1.webp','./assets/station-2.webp','./assets/audio/clips.json','./assets/guide.webp','./assets/arabic.woff2'].map(path=>cache.add(path)));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async()=>{
  for (const key of await caches.keys()) if (key.startsWith('physics-pages-') && key !== version) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.headers.has('Range') || new URL(event.request.url).pathname.startsWith('/api/') || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith(fetch(event.request).then(async response => {
    if (response.status === 200) {
      const cache = await caches.open(version);
      await cache.put(event.request,response.clone());
    }
    return response;
  }).catch(async () => (await caches.match(event.request)) || (event.request.mode === 'navigate' && await caches.match(new URL('./',self.registration.scope))) || Response.error()));
});
