import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  base: "/My-Life-Calendar/",
  preview: { host: "127.0.0.1", port: 4174, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
  });
  page.setDefaultTimeout(5000);
  page.on("pageerror", (err) => console.error(err));
  const click = (id) =>
    page
      .locator('[data-do="' + id + '"]')
      .first()
      .click();
  await page.goto("http://127.0.0.1:4174/My-Life-Calendar/");
  await page.waitForSelector(".cell");
  await page.screenshot({ path: "desktop.png" });
  await click("new:event");
  await page.fill("[name=title]", "Sample");
  await page.click("#edit .gold");
  await page.click('.entry:has-text("Sample")');
  await page.fill("[name=title]", "Updated");
  await page.click("#edit .gold");
  await page.waitForSelector('.entry:has-text("Updated")');
  await page.reload();
  await page.click('.entry:has-text("Updated")');
  page.once("dialog", (d) => d.accept());
  await page.click('[data-do^="delete:"]');
  await page.waitForSelector('.entry:has-text("Updated")', { state: "detached" });
  await click("feel:1");
  await page.waitForSelector(".chosen");
  await click("view:1");
  assert.equal(await page.locator(".cell").count(), 7);
  await click("view:2");
  await page.click('[href="#journal"]');
  await click("new:journal");
  await page.fill("[name=title]", "Test diary");
  await page.setInputFiles("#photo input[type=file]", "public/heart-192.png");
  await page.click("#edit .gold");
  await page.click(".entry");
  await page.waitForSelector("dialog img:not([hidden])");
  await click("close");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForSelector(".entry");
  await page.click('a[href="#settings"]');
  const downloading = page.waitForEvent("download");
  await click("export");
  const backup = await (await downloading).path();
  await page.click('a[href="#journal"]');
  await page.click(".entry");
  page.once("dialog", (d) => d.accept());
  await page.click('[data-do^="delete:"]');
  await page.waitForSelector(".entry", { state: "detached" });
  await page.click('a[href="#settings"]');
  page.once("dialog", (d) => d.accept());
  await page.setInputFiles("#import", backup);
  await page.waitForFunction(
    () => document.querySelector("#import").files.length === 0,
  );
  await page.click('a[href="#journal"]');
  await page.click(".entry");
  await page.waitForSelector("dialog img:not([hidden])");
  await click("close");
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    for (const hash of [
      "home",
      "calendar",
      "countdown",
      "mood",
      "journal",
      "timeline",
      "appearance",
      "settings",
    ]) {
      await page.evaluate((h) => (location.hash = h), hash);
      await page.waitForSelector('a.active[href="#' + hash + '"]', {
        state: "attached",
      });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        hash + " " + width,
      );
      if (hash === "home" && width === 390)
        await page.screenshot({ path: "mobile.png" });
    }
  }
  console.log(
    "CRUD, mood, views, journal photo, offline refresh, responsive routes passed",
  );
} finally {
  await browser?.close();
  await server.close();
}
