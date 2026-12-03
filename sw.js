
const key='indo-buffet-'+ 'd4f66dfee48b'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["180.png","192.png","4.webp","5.webp","512.png","6.webp","7.webp","8.webp","Bold.woff2","Manrope-LICENSE.txt","Regular.woff2","index.html","kiosk.jpg","manifest.webmanifest","manrope.woff2","mark.svg","p0.webp","p1.webp","p2.webp","p3.webp","p4.webp","p5.webp","assets/Buffet-CsGbO_Oa.js","assets/Buffet-r9QaZkPH.css","assets/index-B2kxMZ9M.css","assets/index-BGQoBdRh.js"].map(f=>new Request(f,{cache:'reload'})))))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('indo-buffet-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 const r=e.request,u=new URL(r.url)
 if(!u.href.startsWith(self.registration.scope)||r.method!=='GET'||u.pathname.endsWith('.mp4'))return
 e.respondWith(caches.open(key).then(async c=>(await c.match(r.mode==='navigate'?'index.html':r,{ignoreSearch:true,ignoreVary:true}))||fetch(r)))
}
