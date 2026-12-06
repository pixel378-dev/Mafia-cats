/* Mafia Cats: keeps the game on the phone, so the app opens fast and without internet.
   Online games still need internet. */
const VERSION='mafia-8025002dcdb3',FONTS='mafia-fonts',CSS='https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Baloo+Bhaijaan+2:wght@500;700;800&family=Lilita+One&family=Lalezar&display=swap';
const FILES=['./','manifest.webmanifest','icon-192.png','icon-512.png','maskable-512.png','apple-touch-icon.png'];
const SLOW=4000;   /* after this long, open the saved copy and fetch the new one behind it */

self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(VERSION);
  await c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})));
  await Promise.race([saveFonts().catch(()=>{}),new Promise(ok=>setTimeout(ok,8000))]);
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('mafia-')&&k!==VERSION&&k!==FONTS)await caches.delete(k);
  await self.clients.claim();
})()));

async function saveFonts(){
  const css=await font(CSS),text=await css.text();
  await Promise.allSettled([...new Set(text.match(/https:\/\/fonts\.gstatic\.com\/[^)'"\s]+/g)||[])].map(font));
}
/* fonts: the saved copy first */
async function font(url){
  const c=await caches.open(FONTS),had=await c.match(url,{ignoreVary:true});if(had)return had;
  const res=await fetch(url);if(res.ok)await c.put(url,res.clone());return res;
}
/* the game page: the newest from the website, the saved one when there is no (or a slow) connection */
async function page(e){
  const c=await caches.open(VERSION),saved=await c.match('./');
  const fresh=(async()=>{
    const res=await fetch(e.request.url,{cache:'no-cache'});
    if(!res.ok)throw new Error(res.status);
    /* only keep it if it really is the game, not a Wi-Fi sign-in page */
    if(!(await res.clone().text()).includes('<meta name="mafia-cats-app">')){if(saved)throw new Error('not the game');return res}
    await c.put('./',res.clone());return res;
  })();
  if(!saved)return fresh.catch(()=>fetch(e.request));
  e.waitUntil(fresh.catch(()=>{}));
  return Promise.race([fresh.then(r=>r,()=>saved.clone()),new Promise(ok=>setTimeout(()=>ok(saved.clone()),SLOW))]);
}

self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url),home=new URL('./',self.location).pathname;
  if(url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com')return e.respondWith(font(url.href).catch(()=>fetch(e.request)));
  if(url.origin!==self.location.origin)return;
  if(e.request.mode==='navigate'){if(url.pathname===home||url.pathname===home+'index.html')e.respondWith(page(e));return}
  e.respondWith(caches.match(e.request,{cacheName:VERSION}).then(had=>had||fetch(e.request)));
});
