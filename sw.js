/* PROMETHEUS offline shell. Player state remains in localStorage. */
const CACHE_PREFIX='prometheus-shell-';
const CACHE_VERSION=CACHE_PREFIX+'0.11.0';
const ASSETS=[
 './index.html','./style.css','./src/app.js','./src/data.js','./src/armour.js','./src/missions.js','./src/engine.js','./src/base.js','./src/tree.js',
 './manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png',
 './icons/icon-maskable-512.png','./icons/apple-touch-icon.png','./assets/hub-base.webp','./assets/prometheus-logo.webp',
 './assets/research/background.webp','./assets/research/status/active.webp','./assets/research/status/available.webp','./assets/research/status/completed.webp','./assets/research/status/duration.webp','./assets/research/status/locked.webp','./assets/research/status/queued.webp','./assets/research/thumbnails/INF-001.webp','./assets/research/thumbnails/INF-002.webp','./assets/research/thumbnails/INF-003.webp','./assets/research/thumbnails/INF-004.webp','./assets/research/thumbnails/INF-030.webp','./assets/research/thumbnails/INF-031.webp','./assets/research/thumbnails/INF-032.webp','./assets/research/thumbnails/INF-033.webp','./assets/research/thumbnails/INF-034.webp','./assets/research/thumbnails/INF-035.webp','./assets/research/thumbnails/INF-036.webp','./assets/research/thumbnails/INF-048.webp','./assets/research/thumbnails/INF-055.webp','./assets/research/thumbnails/INF-056.webp','./assets/research/thumbnails/MET-001.webp','./assets/research/thumbnails/MET-002.webp','./assets/research/thumbnails/MET-011.webp','./assets/research/thumbnails/MET-012.webp','./assets/research/thumbnails/MET-013.webp','./assets/research/thumbnails/MET-014.webp','./assets/research/thumbnails/STR-001.webp','./assets/research/thumbnails/ENE-001.webp','./assets/research/thumbnails/ENE-002.webp','./assets/research/thumbnails/ENE-003.webp','./assets/research/thumbnails/ENE-031.webp','./assets/research/thumbnails/ENE-051.webp','./assets/research/thumbnails/MEC-001.webp','./assets/research/thumbnails/IND-001.webp','./assets/research/thumbnails/IND-101.webp',
 './assets/buildings/power-1.webp','./assets/buildings/power-2.webp','./assets/buildings/power-3.webp','./assets/buildings/power-4.webp',
 './assets/buildings/hangar-1.webp','./assets/buildings/hangar-2.webp','./assets/buildings/hangar-3.webp','./assets/buildings/hangar-4.webp',
 './assets/buildings/warehouse-1.webp','./assets/buildings/warehouse-2.webp','./assets/buildings/warehouse-3.webp','./assets/buildings/warehouse-4.webp',
 './assets/buildings/assembly-1.webp','./assets/buildings/assembly-2.webp','./assets/buildings/assembly-3.webp','./assets/buildings/assembly-4.webp',
 './assets/buildings/dataCenter-1.webp','./assets/buildings/dataCenter-2.webp','./assets/buildings/dataCenter-3.webp','./assets/buildings/dataCenter-4.webp',
 './assets/buildings/mine-1.webp','./assets/buildings/mine-2.webp','./assets/buildings/mine-3.webp','./assets/buildings/mine-4.webp',
 './assets/buildings/furnace-1.webp','./assets/buildings/furnace-2.webp','./assets/buildings/furnace-3.webp','./assets/buildings/furnace-4.webp',
 './assets/buildings/structural-1.webp','./assets/buildings/structural-2.webp','./assets/buildings/structural-3.webp','./assets/buildings/structural-4.webp',
 './assets/buildings/maintenance-1.webp','./assets/buildings/maintenance-2.webp','./assets/buildings/maintenance-3.webp','./assets/buildings/maintenance-4.webp',
 './assets/buildings/energyLab-1.webp','./assets/buildings/energyLab-2.webp','./assets/buildings/energyLab-3.webp','./assets/buildings/energyLab-4.webp',
 './assets/buildings/logistics-1.webp','./assets/buildings/logistics-2.webp','./assets/buildings/logistics-3.webp','./assets/buildings/logistics-4.webp',
 './assets/buildings/robotics-1.webp','./assets/buildings/robotics-2.webp','./assets/buildings/robotics-3.webp','./assets/buildings/robotics-4.webp',
 './assets/buildings/recycling-1.webp','./assets/buildings/recycling-2.webp','./assets/buildings/recycling-3.webp','./assets/buildings/recycling-4.webp',
 './assets/buildings/command-1.webp','./assets/buildings/command-2.webp','./assets/buildings/command-3.webp','./assets/buildings/command-4.webp',
 './assets/buildings/command-5.webp',
 './assets/buildings/command-6.webp',
 './assets/buildings/command-11.webp',
 './assets/buildings/command-16.webp',
 './assets/buildings/command-21.webp',
 './assets/buildings/command-30.webp',
 './assets/production/furnace.webp',
 './assets/materials/ironOre.webp',
 './assets/materials/copperOre.webp',
 './assets/materials/tinOre.webp',
 './assets/materials/coal.webp',
 './assets/materials/silicaOre.webp',
 './assets/materials/petroleum.webp',
 './assets/materials/lithiumOre.webp',
 './assets/materials/aluminumOre.webp',
 './assets/materials/nickelOre.webp',
 './assets/materials/manganeseOre.webp',
 './assets/materials/cobaltOre.webp',
 './assets/materials/iron.webp',
 './assets/materials/copper.webp',
 './assets/materials/tin.webp',
 './assets/materials/carbon.webp',
 './assets/materials/silica.webp',
 './assets/materials/lithium.webp',
 './assets/materials/aluminum.webp',
 './assets/materials/nickel.webp',
 './assets/materials/manganese.webp',
 './assets/materials/cobalt.webp',
 './assets/materials/steel.webp',
 './assets/materials/bronze.webp',
 './assets/materials/dural.webp',
 './assets/materials/nickelSteel.webp',
 './assets/departments/metal.webp',
 './assets/departments/deep.webp',
 './assets/departments/mineral.webp',
 './assets/departments/energetic.webp',
 './assets/departments/exotic.webp',
 './assets/departments/strategic.webp'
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
  // A page opened by the previous version would mix its code with the new pictures: open it again.
  // Not awaited: the new navigation waits for this activation. Without the hash it is a real reload.
  if(names.some(n=>n.startsWith(CACHE_PREFIX)&&n!==CACHE_VERSION))for(const page of await self.clients.matchAll({type:'window'}))page.navigate(page.url.split('#')[0]).catch(()=>{});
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
