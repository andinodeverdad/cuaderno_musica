import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
const offline: Plugin = {
  name: 'offline',
  apply: 'build',
  generateBundle(_, bundle) {
    const files = [...Object.keys(bundle).filter(file=>file!=='index.html').map(file => './' + file), './manifest.webmanifest', './icon.png'];
    const version = createHash('sha256').update('shell-v2').update(JSON.stringify(Object.values(bundle).map(item => item.type === 'chunk' ? item.code : String(item.source)))).digest('hex').slice(0, 14);
    this.emitFile({type:'asset', fileName:'sw.js', source:`
const prefix = 'cuaderno:' + self.registration.scope + ':';
const cache = prefix + '${version}';
const shell = new URL('./?build=${version}', self.registration.scope);
const entry = ${JSON.stringify(Object.values(bundle).find(item=>item.type==='chunk'&&item.isEntry)?.fileName)};
const assetOptions = {ignoreVary:true};
self.addEventListener('install', event => event.waitUntil((async () => {
  const store = await caches.open(cache);
  const response = await fetch(shell, {cache:'reload'});
  if (!response.ok || !(await response.clone().text()).includes(entry)) throw Error('The new app shell is not available yet.');
  await store.addAll(${JSON.stringify(files)});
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
`});
  }
};
export default defineConfig({base:'./',preview:{allowedHosts:['.preview.chatgpt.site']},plugins:[offline]});
