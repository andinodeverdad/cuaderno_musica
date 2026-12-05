import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
const offline: Plugin = {
  name: 'offline',
  apply: 'build',
  generateBundle(_, bundle) {
    const files = ['./', ...Object.keys(bundle).map(file => './' + file), './manifest.webmanifest', './icon.png'];
    const version = createHash('sha256').update(JSON.stringify(Object.values(bundle).map(item => item.type === 'chunk' ? item.code : String(item.source)))).digest('hex').slice(0, 14);
    this.emitFile({type:'asset', fileName:'sw.js', source:`
const prefix = 'cuaderno:' + self.registration.scope + ':';
const cache = prefix + '${version}';
self.addEventListener('install', event => event.waitUntil(caches.open(cache).then(store => store.addAll(${JSON.stringify(files)})).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cache).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(cache).then(async store => {
    if (event.request.mode === 'navigate') return await store.match(self.registration.scope) || fetch(event.request);
    return await store.match(event.request, {ignoreVary:true}) || fetch(event.request);
  }));
});
`});
  }
};
export default defineConfig({base:'./',preview:{allowedHosts:['.preview.chatgpt.site']},plugins:[offline]});
