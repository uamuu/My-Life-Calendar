import {createServer} from "node:http";
import {readFileSync} from "node:fs";
import {chromium} from "playwright-core";
import assert from "node:assert/strict";
let old=true;
const server=createServer((req,res)=>{
  const file=new URL(req.url,"http://localhost").pathname.slice(1)||"index.html";
  if(!/^(assets\/)?[a-zA-Z0-9_-]+\.\w+$/.test(file)){res.writeHead(404).end();return}
  const types={js:"text/javascript",html:"text/html",css:"text/css",svg:"image/svg+xml"};
  res.setHeader("Content-Type",types[file.split(".").pop()]||"application/octet-stream");
  res.setHeader("Cache-Control","no-store");
  if(old&&file==="sw.js")return res.end(`
    self.oninstall=e=>e.waitUntil(caches.open('my-life-old').then(c=>c.add('./')))
    self.onfetch=e=>e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request)))`);
  if(old&&file==="index.html")return res.end('<title>old</title><script>navigator.serviceWorker.register("./sw.js")</script>');
  try{res.end(readFileSync("dist/"+file))}catch{res.writeHead(404).end()}
});
server.listen(0,"127.0.0.1");
const browser=await chromium.launch({channel:"chrome"});
try{
  const page=await browser.newPage();
  page.setDefaultTimeout(8000);
  const base="http://127.0.0.1:"+server.address().port+"/";
  await page.goto(base);
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  old=false;
  await page.reload();
  assert.equal(await page.title(),"old");
  await page.goto(base+"?v=withu2");
  await page.waitForSelector(".login .wordmark");
  await page.waitForFunction(async()=>!(await caches.has("my-life-old")));
  await page.goto(base);
  await page.waitForSelector(".login .wordmark");
  await page.context().setOffline(true);
  await page.goto(base+"?offline=1");
  assert.match(await page.title(),/Calendar with U/);
  await page.waitForFunction(()=>document.querySelector(".wordmark")?.naturalWidth>0);
  console.log("Stale cache reproduced, updated, normal and offline navigation passed");
}finally{await browser.close();server.close()}
