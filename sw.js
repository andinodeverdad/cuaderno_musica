
const prefix = 'cuaderno:' + self.registration.scope + ':';
const cache = prefix + 'ab2311094136f4';
self.addEventListener('install', event => event.waitUntil(caches.open(cache).then(store => store.addAll(["./","./assets/index-BsOVdfn_.js","./assets/index-B0pKkjn_.css","./manifest.webmanifest","./icon.png"])).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cache).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(cache).then(async store => {
    if (event.request.mode === 'navigate') return await store.match(self.registration.scope) || fetch(event.request);
    return await store.match(event.request, {ignoreVary:true}) || fetch(event.request);
  }));
});
