/* Cache only application files, never personal notes, PDFs or external media. */
const CACHE_NAME='masar-static-v21-road-design';
const SCOPE=self.registration.scope;
const CORE=['./','./index.html','./assets/site.css','./assets/course-data.js','./assets/site.js','./icon.svg','./manifest.webmanifest'];
const FONTS=['arabic-400','arabic-600','arabic-700','latin-400','latin-600','latin-700'].map(n=>'./assets/fonts/plex-'+n+'.woff2');
const PICTURES=['book','cards','cone','follow1','follow2','follow3','followbit','gauge','hero-phone','hero','intersection1','intersection2','intersection3','lane1','lane2','lane3','lane4','licence','light-green','light-red','light','markings1','markings2','mirror','nightbit','note','parkbit','parking1','parking2','parking3','qsign','review-phone','review','roadbit','roundabout1','roundabout2','roundabout3','roundbit','screen','signs','star-dark','star-pale','star-white','walkbit','week-phone','week','wheel'].map(n=>'./assets/ui/'+n+'.webp');
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll([...CORE,...FONTS,...PICTURES])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('masar-static-')&&k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET'||!req.url.startsWith(SCOPE))return;
 if(req.mode==='navigate'){
   e.respondWith(fetch(req).then(res=>{
     if(res&&res.ok){const copy=res.clone();e.waitUntil(caches.open(CACHE_NAME).then(c=>c.put('./index.html',copy)))}
     return res;
   }).catch(()=>caches.match('./index.html')));
   return;
 }
 if(new URL(req.url).pathname.includes('/assets/')){
   e.respondWith(caches.match(req).then(cached=>cached||fetch(req)));
 }
});
