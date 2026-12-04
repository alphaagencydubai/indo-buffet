import fs from "node:fs";
import { createHash } from "node:crypto";
const files = fs
  .readdirSync("dist", { recursive: true })
  .filter(
    (f) =>
      !f.startsWith(".") &&
      f !== "sw.js" &&
      fs.statSync("dist/" + f).isFile() &&
      !/\.mp4$/.test(f),
  );
const hash = createHash("sha256");
for (const f of files) hash.update(fs.readFileSync("dist/" + f));
fs.writeFileSync(
  "dist/sw.js",
  `
const key='indo-buffet-'+ '${hash.digest("hex").slice(0, 12)}'
const appKeys=async()=>(await caches.keys()).filter(k=>k.startsWith('indo-buffet-'))
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(files)}.map(f=>new Request(f+'?v='+key,{cache:'reload'})))).then(()=>self.skipWaiting()))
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
`,
);
fs.writeFileSync("dist/.nojekyll", "");
