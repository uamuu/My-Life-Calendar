// Exercise the production client against a browser-intercepted data service.
import { build, preview } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const host = "https://calendar.invalid";
process.env.VITE_SUPABASE_URL = host;
process.env.VITE_SUPABASE_KEY = "sb_publishable_test";
const config = {
  base: "./",
  build: { outDir: "node_modules/.calendar-test" },
  logLevel: "error",
  envFile: false,
};
await build(config);
const server = await preview({
  ...config,
  preview: { port: 4175, host: "127.0.0.1", strictPort: true },
});
let browser;
const data = new Map();
async function device() {
  const page = await browser.newPage({ serviceWorkers: "block" });
  page.on("pageerror", console.error);
  page.setDefaultTimeout(7000);
  await page.route(host + "/**", async (route) => {
    const r = route.request(),
      u = new URL(r.url()),
      method = r.method();
    const user = { id: "fake-owner", role: "authenticated" };
    const send = (json, status = 200) =>
      route.fulfill({
        json,
        status,
        headers: { "access-control-allow-origin": "*" },
      });
    if (u.pathname.endsWith("/token"))
      return send({
        access_token: "test",
        refresh_token: "test",
        expires_in: 3600,
        user,
      });
    if (u.pathname.endsWith("/user")) return send(user);
    if (u.pathname.endsWith("/is_calendar_owner")) return send(true);
    if (u.pathname.endsWith("/entries")) {
      if (method === "GET") return send([...data.values()]);
      const values = r.postDataJSON();
      if (method === "POST") {
        data.set(values.id, values);
        return send([values]);
      }
      if (method === "PATCH") {
        const id = u.searchParams.get("id").slice(3);
        if ("eq." + data.get(id).rev !== u.searchParams.get("rev"))
          return send([]);
        data.set(id, { ...data.get(id), ...values });
        return send([values]);
      }
    }
    return send({}, 404);
  });
  await page.goto("http://127.0.0.1:4175/");
  await page.fill("[name=email]", "sample@example.invalid");
  await page.fill("[name=password]", "test-only");
  await page.click("form button");
  await page.waitForSelector(".cell");
  return page;
}
try {
  browser = await chromium.launch({ channel: "chrome" });
  const a = await device();
  await a.evaluate(() => sessionStorage.clear());
  await a.reload();
  await a.waitForSelector(".cell");
  await a.click("header .gold");
  await a.fill("[name=title]", "Version 1");
  await a.check("[name=remind]");
  await a.click("#edit .gold");
  const synced = async (page) => {
    await page.waitForSelector("dialog", { state: "hidden" });
    await page.waitForSelector('#status:has-text("ซิงก์แล้ว")');
  };
  await synced(a);
  assert.equal(data.size, 1);
  const b = await device();
  await b.click("header .alerts");
  await b.waitForSelector("nav a.active[href*=notifications]");
  assert.equal(await b.innerText(".alerts sup"), "1");
  await b.click('.entry:has-text("Version 1")');
  await b.fill("[name=title]", "Version 2");
  await b.click("#edit .gold");
  await synced(b);
  await a.click("#status");
  await a.click('.entry:has-text("Version 2")');
  a.once("dialog", (d) => d.accept());
  await a.click('[data-do^="delete:"]');
  await synced(a);
  await b.click("#status");
  await b.waitForSelector(".entry", { state: "detached" });
  assert.equal(data.size, 1);
  assert.equal(await b.locator(".alerts sup").count(), 0);
  assert.equal([...data.values()][0].rev, 3);
  await a.click('a[href="#settings"]');
  await a.click('[data-do="logout"]');
  await a.waitForSelector("#remember");
  assert.equal(await a.evaluate(() => Object.keys(localStorage).some(k=>k.endsWith("-auth-token"))),false);
  console.log("Simulated Auth + two clients: insert, update, deletion passed");
} finally {
  await browser?.close();
  await server.close();
}
