// Change the version whenever any app file changes, so phones pick up the update.
const V='daily-plan-2';
const FILES=['./','index.html','style.css','app.js','logic.js','meals.js','push.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('daily-plan-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin) return;
  e.respondWith(caches.open(V).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)));
});
self.addEventListener('push',e=>{
  let d={};try{d=e.data.json();}catch{}
  e.waitUntil(self.registration.showNotification(String(d.title||'Daily Plan'),{body:String(d.body||'Daily Plan'),icon:'icon-192.png',tag:d.tag||'daily'}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(w=>w.length?w[0].focus():self.clients.openWindow('./')));
});
