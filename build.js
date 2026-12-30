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
const version = createHash("sha256")
  .update(readFileSync("dist/index.html"))
  .digest("hex")
  .slice(0, 16);
writeFileSync(
  "dist/sw.js",
  `
const cache='my-life-'+ '${version}', files=${JSON.stringify(["./", ...files])}
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files)))
self.onactivate=e=>e.waitUntil(caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith('my-life-')&&n!==cache).map(n=>caches.delete(n)))))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(cache).then(c=>c.match(e.request,{ignoreVary:true})).then(hit=>hit||fetch(e.request)))}
`,
);
