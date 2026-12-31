/* PROMETHEUS offline shell. Player state remains in localStorage. */
const CACHE_PREFIX='prometheus-shell-';
const CACHE_VERSION=CACHE_PREFIX+'0.3.0';
const ASSETS=[
 './index.html','./style.css','./src/app.js','./src/data.js','./src/armour.js','./src/missions.js','./src/engine.js','./src/base.js',
 './manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png',
 './icons/icon-maskable-512.png','./icons/apple-touch-icon.png','./assets/hub-base.webp','./assets/prometheus-logo.webp'
];
const abs=path=>new URL(path,self.registration.scope).href;
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_VERSION);
  await cache.addAll(ASSETS.map(path=>new Request(abs(path),{cache:'reload'})));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(n=>n.startsWith(CACHE_PREFIX)&&n!==CACHE_VERSION).map(n=>caches.delete(n)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url),scope=new URL(self.registration.scope);
 if(url.origin!==scope.origin)return;
 const appPage=request.mode==='navigate'&&(url.pathname===scope.pathname||url.pathname===new URL(abs('./index.html')).pathname);
 const asset=ASSETS.some(path=>abs(path)===url.href);
 if(!appPage&&!asset)return;
 // Use one coherent, versioned shell even during an update. On the first navigation,
 // fetch normally if installation has not completed.
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE_VERSION);
  const target=appPage?abs('./index.html'):request;
  const cached=await cache.match(target);
  if(cached)return cached;
  const response=await fetch(request);
  if(response.ok&&response.type==='basic')await cache.put(target,response.clone());
  return response;
 })());
});
