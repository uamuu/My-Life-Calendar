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
let recipients = [];
async function device(owner = true, records = data, options = {}) {
  const data = records;
  const page = await browser.newPage({
    serviceWorkers: "block",
    storageState: options.state,
  });
  page.on("pageerror", console.error);
  page.setDefaultTimeout(7000);
  await page.route(host + "/**", async (route) => {
    const r = route.request(),
      u = new URL(r.url()),
      method = r.method();
    const user = {
      id: owner ? "fake-owner" : "fake-member",
      role: "authenticated",
    };
    const send = (json, status = 200) =>
      route.fulfill({
        json,
        status,
        headers: { "access-control-allow-origin": "*" },
      });
    if (u.pathname.endsWith("/signup"))
      return send({ id: "fake-new", email: "sample@example.invalid" });
    if (u.pathname.endsWith("/shared_events"))
      return options.failSharing ? send({}, 503) : send([]);
    if (u.pathname.endsWith("/event_shares")) {
      if (method === "POST") recipients.push(r.postDataJSON());
      if (method === "DELETE") recipients = [];
      return send(recipients);
    }
    if (u.pathname.endsWith("/token"))
      return send({
        access_token: "test",
        refresh_token: "test",
        expires_in: 3600,
        user,
      });
    if (u.pathname.endsWith("/user")) return send(user);
    if (u.pathname.endsWith("/is_calendar_owner")) {
      if (options.failRole) {
        options.failRole = false;
        return send({}, 403);
      }
      return send(owner);
    }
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
  if (options.callback) page.once("dialog", (d) => d.accept());
  await page.goto(
    "http://127.0.0.1:4175/" +
      (options.callback
        ? "#access_token=test&refresh_token=test&expires_in=3600&token_type=bearer&type=signup"
        : ""),
  );
  if (options.callback || options.state) return page;
  await page.fill("[name=email]", "sample@example.invalid");
  await page.fill("[name=password]", "test-only");
  await page.click(".login .outline");
  await page.click("form button.gold");
  await page.waitForSelector("small:has-text('Check your email')");
  await page.fill("[name=password]", "test-only");
  await page.click("form button");
  await page.waitForSelector(".cell");
  return page;
}
try {
  browser = await chromium.launch({ channel: "chrome" });
  const a = await device();
  const confirmed = await device(false, new Map(), { callback: true });
  await confirmed.waitForSelector(".cell");
  const state = await confirmed.context().storageState();
  await confirmed.close();
  const reopened = await device(false, new Map(), {
    state,
    failSharing: true,
    failRole: true,
  });
  await reopened.click("#retry-session");
  await reopened.waitForSelector(".cell");
  await reopened.close();
  await a.waitForSelector('[data-do="new:internship"]');
  const member = await device(false, new Map());
  for (const width of [1366, 390, 320, 900]) {
    await member.setViewportSize({ width, height: 850 });
    for (const route of ["settings", "home"]) {
      await member.evaluate((route) => (location.hash = route), route);
      await member.waitForSelector(
        route === "settings" ? ".settings-layout" : ".overview",
      );
      await member.evaluate(() => document.fonts.ready);
      const header = await member.locator("header").boundingBox();
      const avatar = await member.locator("header .avatar").boundingBox();
      assert.ok(Math.abs(header.x + header.width - avatar.x - avatar.width) < 2);
      if (process.env.CALENDAR_SCREENSHOTS && [1366, 390].includes(width)) {
        await member.waitForTimeout(350);
        await member.screenshot({ path: `node_modules/${route}-${width}.png` });
      }
      assert.ok(
        await member.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        route + width,
      );
    }
  }
  assert.equal(await member.locator('[data-do="new:internship"]').count(), 0);
  await member.click('[data-do="goal-heading"]');
  await member.fill("[name=heading]", "Reading plan");
  await member.click("#heading .gold");
  await member.waitForSelector('h3:has-text("Reading plan")');
  await member.locator('[data-do="new:goal"]').first().click();
  assert.equal(await member.locator("option[value=internship]").count(), 0);
  await member.fill("[name=title]", "Read");
  await member.fill("[name=unit]", "books");
  await member.fill("[name=targetAmount]", "4");
  await member.fill("[name=amount]", "1");
  await member.click("#edit .gold");
  await member.waitForSelector('.goal-row:has-text("25%")');
  await member.click(".goal-row [role=checkbox]");
  await member.waitForSelector('.goal-row:has-text("100%")');
  await member.click('[data-do="goal-prev"]');
  assert.equal(await member.locator(".goal-row").count(), 0);
  await member.click('[data-do="goal-next"]');
  await member.click(".goal-row [role=checkbox]");
  await member.waitForSelector('.goal-row:has-text("25%")');
  await member.waitForSelector('#status:has-text("ซิงก์แล้ว")', {
    state: "attached",
  });
  await member.reload();
  await member.waitForSelector('h3:has-text("Reading plan")');
  await member.waitForSelector('.goal-row:has-text("25%")');
  await member.click('[data-do="profile"]');
  await member.fill("[name=displayName]", "Mali");
  await member.setInputFiles(
    "#profile input[type=file]",
    "public/heart-192.png",
  );
  await member.waitForSelector("#portrait img");
  await member.click("#profile .gold");
  await member.waitForSelector('.profile:has-text("Mali") img');
  await member.waitForSelector('#status:has-text("ซิงก์แล้ว")', {
    state: "attached",
  });
  await member.reload();
  await member.waitForSelector('.profile:has-text("Mali") img');
  await member.click('[data-do="profile"]');
  await member.click("#remove-avatar");
  await member.click("#profile .gold");
  await member.waitForSelector(".profile span.avatar");
  assert.equal(await a.locator('.profile:has-text("Mali")').count(), 0);
  await member.close();
  await a.evaluate(() => sessionStorage.clear());
  await a.reload();
  await a.waitForSelector(".cell");
  await a.click(".daily-note");
  await a.waitForSelector('.daily-note[aria-pressed="true"]');
  const initial = Number(
    await a
      .locator(".alerts sup")
      .first()
      .textContent({ timeout: 700 })
      .catch(() => 0),
  );
  await a.click("header .gold");
  await a.fill("[name=title]", "Version 1");
  await a.check("[name=remind]");
  await a.click("#edit .gold");
  const synced = async (page) => {
    await page.waitForSelector("dialog", { state: "hidden" });
    await page.waitForSelector('#status:has-text("ซิงก์แล้ว")', {
      state: "attached",
    });
  };
  await synced(a);
  await a.click('[data-do="sharing"]');
  await a.fill(
    "#shares [name=recipient]",
    "11111111-1111-4111-8111-111111111111",
  );
  await a.click("#shares .gold");
  await a.click("[data-revoke]");
  await a.waitForSelector("[data-revoke]", { state: "detached" });
  assert.equal(recipients.length, 0);
  await a.click('dialog [data-do="close"]');
  assert.equal(data.size, 1);
  const b = await device();
  await b.click("header .alerts");
  await b.waitForSelector("nav a.active[href*=notifications]");
  assert.equal(await b.innerText(".alerts sup"), String(initial + 1));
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
  await b.waitForSelector('.entry:has-text("Version 2")', {
    state: "detached",
  });
  assert.equal(data.size, 1);
  assert.equal(
    Number(
      await b
        .locator(".alerts sup")
        .textContent({ timeout: 700 })
        .catch(() => 0),
    ),
    initial,
  );
  assert.equal([...data.values()][0].rev, 3);
  await a.click('[data-do="new:internship"]');
  await a.fill("[name=title]", "Intern");
  await a.fill("[name=date]", "2027-01-16");
  await a.fill("[name=start]", "2027-01-04");
  assert.equal(await a.locator("#work-fields :checked").count(), 6);
  await a.click("#edit .gold");
  await synced(a);
  assert.equal(await a.locator(".schedule progress").getAttribute("max"), "12");
  await a.setViewportSize({ width: 390, height: 844 });
  await a.waitForSelector(".dock");
  assert.equal(await a.locator(".prayer-grid b").count(), 5);
  await a.waitForSelector("#prayer-clock");
  await a.waitForSelector(".ring");
  await a.waitForTimeout(900);
  await a.screenshot({ path: "updated.png" });
  await a.click('[data-do="today"]');
  await a.evaluate(() => window.scrollTo(0, 0));
  await a.waitForSelector("#weather b");
  await a.click(".daily-note");
  await a.waitForSelector('.daily-note[aria-pressed="false"]');
  const note = await a.locator(".daily-note").boundingBox();
  const grid = await a.locator(".calendar").boundingBox();
  assert.ok(note.y + note.height <= grid.y && note.y + note.height < 600);
  await a.waitForTimeout(500);
  await a.screenshot({ path: "weather.png" });
  await a.evaluate(() => (document.body.dataset.theme = "night"));
  await a.waitForTimeout(500);
  await a.screenshot({ path: "dark.png" });
  await a.locator(".prayers").screenshot({ path: "prayer.png" });
  await a.click(".dock .fab");
  await a.click(".quick [data-do='new:event']");
  await a.fill("[name=title]", "Appointment");
  await a.fill("[name=time]", "15:00");
  await a.selectOption("[name=lead]", "30");
  await a.click("#edit .gold");
  await a.waitForSelector('[data-do^="ics:"]');
  const downloaded = a.waitForEvent("download");
  await a.click('[data-do^="ics:"]');
  assert.ok((await downloaded).suggestedFilename().endsWith(".ics"));
  await a.click("dialog h2 button");
  await synced(a);
  assert.ok([...data.values()].some((x) => x.body.lead === "30"));
  const savedEvent = [...data.values()].find((x) => x.body.lead === "30").body;
  await a.clock.setFixedTime(new Date(savedEvent.date + "T14:30:00+07:00"));
  await a.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await a.waitForSelector('body > output:has-text("Appointment")');
  await a.click('.dock [href="#calendar"]');
  await a.waitForSelector('.dock [href="#calendar"][aria-current]');
  assert.ok(
    await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await a.setViewportSize({ width: 1280, height: 900 });
  await a.click('a[href="#settings"]');
  await a.click('[data-do="logout"]');
  await a.waitForSelector("#remember");
  assert.equal(
    await a.evaluate(() =>
      Object.keys(localStorage).some((k) => k.endsWith("-auth-token")),
    ),
    false,
  );
  console.log("Simulated Auth + two clients: insert, update, deletion passed");
} finally {
  await browser?.close();
  await server.close();
}
