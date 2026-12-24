const CACHE='darkroom-v1',SHELL=['./','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
// Show the saved copy at once, then refresh it in the background for next time.
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin&&!/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return;
const fresh=caches.open(CACHE).then(c=>fetch(e.request,{cache:'no-cache'}).then(async r=>{if(r.ok||r.type=='opaque')await c.put(e.request,r.clone());return r}));
e.waitUntil(fresh.catch(()=>{}));e.respondWith(caches.match(e.request).then(hit=>hit||fresh))});
