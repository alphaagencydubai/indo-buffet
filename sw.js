
const key='indo-buffet-'+ 'd22231393c75'
const appKeys=async()=>(await caches.keys()).filter(k=>k.startsWith('indo-buffet-'))
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["180.png","192.png","4.webp","5.webp","512.png","6.webp","7.webp","8.webp","Bold.woff2","Manrope-LICENSE.txt","Regular.woff2","index.html","kiosk.jpg","manifest.webmanifest","manrope.woff2","mark.svg","p0.webp","p1.webp","p2.webp","p3.webp","p4.webp","p5.webp","assets/Buffet-BuQZaxjH.css","assets/Buffet-FOTuVIj6.js","assets/DeliveryMap-RQn-YPz2.js","assets/DeliveryMap-vh-t_kPv.css","assets/index-B69zyGl-.css","assets/index-Cs2gQIqm.js"].map(f=>new Request(f+'?v='+key,{cache:'reload'})))).then(()=>self.skipWaiting()))
// Leave the previous build available for lazy imports in already open tabs.
self.onactivate=e=>e.waitUntil((async()=>{
 const previous=(await appKeys()).filter(k=>k!==key)
 for(let k of previous.slice(0,-1))await caches.delete(k)
 await self.clients.claim()
})())
self.onfetch=e=>{
 const r=e.request,u=new URL(r.url)
 if(!u.href.startsWith(self.registration.scope)||r.method!=='GET'||u.pathname.endsWith('.mp4'))return
 e.respondWith((async()=>{
   const find=async(k)=>(await caches.open(k)).match(r.mode==='navigate'?'index.html':r,{ignoreSearch:true,ignoreVary:true})
   const hit=await find(key)
   if(hit)return hit
   if(u.pathname.includes('/assets/'))for(let k of await appKeys()){
     if(k===key)continue
     const old=await find(k)
     if(old)return old
   }
   return fetch(r)
 })())
}
