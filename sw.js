const CACHE='pg-correo-v17-1';
const FILES=['./index.html','./logo.png','./manifest.webmanifest','./icon-192.png','./icon-512.png','./favicon-32x32.png','./pg-club-acceso.js?v=171','./pg-cuenta-loader.js?v=171','./pg-config.js','./pg-cuenta.css?v=171'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>/^pg-(tarjeta|pin3|correo)/.test(k)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||!FILES.some(f=>new URL(f,self.location.href).href===u.href))return;e.respondWith(fetch(e.request).then(r=>{if(r.ok)e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,r.clone())));return r;}).catch(()=>caches.open(CACHE).then(c=>c.match(e.request)).then(r=>r||Response.error())));});
