import fs from "node:fs";
import { createHash } from "node:crypto";
const files = fs
  .readdirSync("dist", { recursive: true })
  .filter((f) => !f.startsWith(".") && f !== "sw.js" && fs.statSync("dist/" + f).isFile() && !/\.mp4$/.test(f));
const hash = createHash("sha256");
for (const f of files) hash.update(fs.readFileSync("dist/" + f));
fs.writeFileSync(
  "dist/sw.js",
  `
const key='indo-buffet-'+ '${hash.digest("hex").slice(0, 12)}'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(files)}.map(f=>new Request(f,{cache:'reload'})))))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('indo-buffet-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 const r=e.request,u=new URL(r.url)
 if(!u.href.startsWith(self.registration.scope)||r.method!=='GET'||u.pathname.endsWith('.mp4'))return
 e.respondWith(caches.open(key).then(async c=>(await c.match(r.mode==='navigate'?'index.html':r,{ignoreSearch:true,ignoreVary:true}))||fetch(r)))
}
`,
);
fs.writeFileSync("dist/.nojekyll", "");
