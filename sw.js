/* Ilm Portal service worker.
   Purpose: let the portal open offline after the first visit.
   Strategy: network first (so a new version is picked up as soon as there is a connection), with a 4-second timeout, then the cached copy.
   Only same-origin GET requests that succeed are cached. Version the cache with the app version so old caches are removed on activate.
   Keep V in step with APP_VERSION in data.js (tests/regression.js checks this). */
const V='ilm-2026.12.12-c';
const FILES=['./','index.html','style.css','fonts.css','data.js','app.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','quick-card.png','invitation-card.png']
  .concat(Array.from({length:14},(_,i)=>'fonts/f'+String(i+1).padStart(2,'0')+'.woff2'));
self.addEventListener('install',e=>{
  /* Add each file on its own so one missing file cannot stop the whole install. */
  e.waitUntil(caches.open(V).then(c=>Promise.all(FILES.map(f=>c.add(f).catch(()=>null)))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k.indexOf('ilm-')===0).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin!==self.location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(V);
    try{
      const res=await Promise.race([fetch(r),new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),4000))]);
      if(res&&res.ok&&res.type==='basic')c.put(r,res.clone());
      return res;
    }catch(err){
      const hit=await c.match(r,{ignoreSearch:true});
      if(hit)return hit;
      if(r.mode==='navigate'){const idx=await c.match('index.html')||await c.match('./');if(idx)return idx}
      return new Response('Offline, and this file was not saved on this device yet.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});
