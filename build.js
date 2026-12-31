import { build } from "vite";
import { Resvg } from "@resvg/resvg-js";
import { writeFileSync, readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const logo = readFileSync("public/calendar-heart.svg","utf8").replace('viewBox="153 153 948 948"', 'viewBox="0 0 1254 1254"');
for (const n of [180, 192, 512]) {
  const icon = new Resvg(logo, {background:"white",fitTo:{mode:"width",value:n}});
  writeFileSync("public/heart-" + n + ".png", icon.render().asPng());
}
await build({ base: "./" });
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((x) => x.isFile())
  .map(
    (x) => "./" + (x.parentPath + "/" + x.name).replaceAll("\\", "/").slice(5),
  );
const hash = createHash("sha256");
for (const path of files.sort())
  hash.update(path).update(readFileSync("dist/" + path));
const version = hash.digest("hex").slice(0, 16);
writeFileSync(
  "dist/sw.js",
  `
const cache='my-life-'+ '${version}', files=${JSON.stringify(["./", ...files])}
self.onpush=e=>e.waitUntil(self.registration.showNotification("Calendar with U",{body:e.data?.json().body||"Calendar",tag:"daily-reminders",icon:new URL("heart-192.png",self.registration.scope).href}))
self.onnotificationclick=e=>{
 e.notification.close()
 e.waitUntil(self.clients.openWindow(new URL("#notifications",self.registration.scope).href))
}
self.oninstall=e=>e.waitUntil((async()=>{
  const c=await caches.open(cache)
  await c.addAll(files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))
  await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil((async()=>{
  await self.clients.claim()
  for(const name of await caches.keys()) if(name.startsWith('my-life-')&&name!==cache) await caches.delete(name)
})())
self.onfetch=e=>{
  const r=e.request
  if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return
  e.respondWith((async()=>{
    const c=await caches.open(cache)
    if(r.mode==='navigate'){
      try{const response=await fetch(r,{cache:'no-cache'});if(response.ok)return response}catch{}
      return c.match('./index.html',{ignoreVary:true})
    }
    return await c.match(r,{ignoreVary:true})||fetch(r)
  })())
}
`,
);
