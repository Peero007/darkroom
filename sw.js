const CACHE='darkroom-v2',SHELL=['./','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!=CACHE).map(n=>caches.delete(n)))).then(()=>clients.claim())));
// Newest version first. The saved copy is used when offline or when the network takes over 5 seconds.
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin&&!/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return;
const fresh=fetch(e.request,{cache:'no-cache'}).then(async r=>{if(r.ok||r.type=='opaque'){const c=await caches.open(CACHE);await c.put(e.request,r.clone())}return r});
e.waitUntil(fresh.catch(()=>{}));
const saved=()=>caches.match(e.request,{ignoreSearch:e.request.mode=='navigate'});
e.respondWith(Promise.race([fresh,new Promise(ok=>setTimeout(ok,5000))]).then(async r=>r||await saved()||fresh).catch(async()=>await saved()||Response.error()))});
