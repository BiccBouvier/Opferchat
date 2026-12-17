// Opferchat: Benachrichtigungen und schneller Start.
// Die Seite kommt sofort aus dem Speicher, gleichzeitig wird die neueste Version geladen.
// Ist sie neu, bekommt die offene App Bescheid und lädt beim nächsten Wechsel neu.
// v59: Logos der App-Tags (apps.webp) werden einmal geladen und gespeichert.
// v58: Firebase-Bibliotheken (feste Version) werden einmal gespeichert und danach nicht mehr geladen.
//      Vor dem Neuladen nach einem Update holt der Worker zuerst die neue Version.
const C='oc-page-1',S='oc-static-1',FB='https://www.gstatic.com/firebasejs/';
const base=()=>new URL('./',self.registration.scope).pathname;
let busy=null;
// Neueste Version holen und speichern; meldet der offenen App, wenn sie neu ist
function refresh(url,notify){
  if(busy)return busy;
  busy=(async()=>{let c=null,hit=null;try{c=await caches.open(C);hit=await c.match(base())}catch(x){}
    const res=await fetch(url||base(),{cache:'no-cache',credentials:'same-origin'});
    if(c&&res&&res.ok&&res.type==='basic'){const txt=await res.clone().text();let old=null;try{old=hit?await hit.clone().text():null}catch(x){}
      if(old!==txt){await c.put(base(),res.clone());const m=txt.match(/name="oc-ver" content="([0-9a-f]+)"/);if(m)await c.put('__ver',new Response(m[1]));
        if(notify&&old!==null){const cs=await self.clients.matchAll({type:'window'});cs.forEach(cl=>cl.postMessage({upd:1}))}}}
    return res})().catch(()=>null).finally(()=>{busy=null});
  return busy}
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==C&&k!==S)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
  if(r.url.startsWith(FB)){e.respondWith((async()=>{let c=null;try{c=await caches.open(S);const hit=await c.match(r.url);if(hit)return hit}catch(x){}
      const res=await fetch(r);if(c&&(res.ok||res.type==='opaque'))c.put(r.url,res.clone()).catch(()=>{});return res})());return}
  // v59: Logos der App-Tags (Datei mit Versionsnummer) einmal laden, dann aus dem Speicher
  if(/\/apps\.webp\?v=/.test(r.url)){e.respondWith((async()=>{let c=null;try{c=await caches.open(S);const hit=await c.match(r.url);if(hit)return hit}catch(x){}
      const res=await fetch(r);if(c&&res.ok){c.put(r.url,res.clone()).catch(()=>{});c.keys().then(ks=>ks.forEach(k=>{if(/\/apps\.webp\?v=/.test(k.url)&&k.url!==r.url)c.delete(k)})).catch(()=>{})}return res})());return}
  if(r.mode!=='navigate')return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;const b=base();
  if(u.pathname!==b&&u.pathname!==b+'index.html')return;
  e.respondWith((async()=>{let hit=null;try{hit=await (await caches.open(C)).match(b)}catch(x){}
    if(hit){e.waitUntil(refresh(r.url,true));return hit}
    const res=await refresh(r.url,false);return res?res.clone():fetch(r)})())});
// Vor dem Neuladen nach einem Update: erst die neue Version sicher speichern, dann antworten
self.addEventListener('message',e=>{const d=e.data||{};
  if(d.fresh)e.waitUntil(refresh(null,false).then(()=>{if(e.ports&&e.ports[0])e.ports[0].postMessage({ok:1})}))});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const gid=e.notification.data&&e.notification.data.gid;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    for(const c of cs){if('focus' in c){if(gid)c.postMessage({gid});return c.focus()}}
    return self.clients.openWindow('./');
  }));
});
