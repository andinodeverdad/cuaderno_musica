
const prefix = 'cuaderno:' + self.registration.scope + ':';
const cache = prefix + '3a98c9c9b8a785';
const shell = new URL('./?build=3a98c9c9b8a785', self.registration.scope);
const entry = "assets/index-CsmLdb4A.js";
const assetOptions = {ignoreVary:true};
self.addEventListener('install', event => event.waitUntil((async () => {
  const store = await caches.open(cache);
  const response = await fetch(shell, {cache:'reload'});
  if (!response.ok || !(await response.clone().text()).includes(entry)) throw Error('The new app shell is not available yet.');
  await store.addAll(["./assets/index-CsmLdb4A.js","./assets/archive-jfZna_63.js","./assets/index-2W8DU6Qe.css","./manifest.webmanifest","./icon.png"]);
  await store.put(shell, response);
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const old = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== cache);
  await Promise.all(old.slice(0, -2).map(key => caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const store = await caches.open(cache);
    if (event.request.mode === 'navigate') {
      try {
        const response = await fetch(event.request, {cache:'no-cache'});
        if (response.ok) return response;
      } catch {}
      return await store.match(shell, assetOptions) || Response.error();
    }
    const current = await store.match(event.request, assetOptions);
    if (current) return current;
    const older = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== cache).reverse();
    for (const key of older) {
      const previous = await (await caches.open(key)).match(event.request, assetOptions);
      if (previous) return previous;
    }
    return fetch(event.request);
  })());
});
