import { build } from "vite";
import { PNG } from "pngjs";
import { writeFileSync, readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
for (const n of [192, 512]) {
  const png = new PNG({ width: n, height: n });
  for (let i = 0; i < n * n; i++) {
    const x = (i % n) / n - 0.5,
      y = Math.floor(i / n) / n;
    const c =
      Math.abs(Math.hypot(x, y - 0.5) - 0.337) < 0.065 &&
      (x < 0 ||
        Math.abs(y - 0.5) > 0.19 ||
        Math.hypot(x - 0.278, Math.abs(y - 0.5) - 0.19) < 0.065);
    const u =
      Math.abs(Math.hypot(x - 0.055, Math.max(0, y - 0.53)) - 0.133) < 0.05 &&
      (y > 0.38 || Math.hypot(Math.abs(x - 0.055) - 0.133, y - 0.38) < 0.05);
    png.data.set(
      c ? [255, 182, 0, 255] : u ? [51, 133, 255, 255] : [17, 17, 17, 255],
      i * 4,
    );
  }
  writeFileSync("public/" + n + ".png", PNG.sync.write(png));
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
self.onpush=e=>e.waitUntil(self.registration.showNotification("Calendar with U",{body:e.data?.json().body||"Calendar",tag:"daily-reminders",icon:new URL("192.png",self.registration.scope).href}))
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
