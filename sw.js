const cacheName='khldwn-mind-v5';
const assets=['./','./index.html','./style.css?v=5','./app.mjs?v=5','./boot.mjs?v=5','./language.mjs','./en.mjs?v=5','./game-art.webp','./khaldon-logo.webp','./engine.mjs','./chess.mjs','./boards.mjs','./interactive.mjs','./state.mjs','./manifest.webmanifest?v=5','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(Promise.all([
 caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('khldwn-mind-')&&key!==cacheName).map(key=>caches.delete(key)))),
 self.clients.claim()
])));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
 if(event.request.mode==='navigate'){
  event.respondWith(fetch(event.request).catch(()=>caches.match('./index.html')));
  return;
 }
 event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));
});
