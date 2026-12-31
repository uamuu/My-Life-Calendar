import * as webpush from "web-push";
import { day, shift } from "../src/core.js";
import { holidaysForYear } from "../src/dates.js";
const { URL_CAL, KEY_CAL, PUSH_PUBLIC, PUSH_PRIVATE, DELIVERY } = process.env;
if (
  !DELIVERY ||
  !PUSH_PRIVATE ||
  !PUSH_PUBLIC ||
  !KEY_CAL ||
  URL_CAL !== "https://zdyvjpdfcxdgnmwhtcgb.supabase.co"
)
  throw Error("Missing delivery configuration");
const res = await fetch(URL_CAL + "/rest/v1/rpc/calendar_digest", {
  method: "POST",
  headers: { apikey: KEY_CAL, "Content-Type": "application/json" },
  body: JSON.stringify({ delivery_token: DELIVERY }),
});
if (res.status === 404) {
  console.warn("::warning::Waiting for Supabase calendar_digest setup. No push sent.");
  process.exit(0);
}
if (!res.ok) throw Error("Check push setup in Supabase");
const data = await res.json(),
  today = day(),
  end = shift(today, 7);
const extra = [...new Set([today.slice(0, 4), end.slice(0, 4)])]
  .flatMap((y) => holidaysForYear(y))
  .filter((x) => x.date >= today && x.date <= end && data[x.group] !== "off");
const n = data.count + extra.length;
webpush.setVapidDetails(
  "https://uamuu.github.io/My-Life-Calendar/",
  PUSH_PUBLIC,
  PUSH_PRIVATE,
);
let failed = false;
if (n)
  for (const sub of data.devices || []) {
    try {
      const url = new URL(sub.endpoint);
      if (
        url.protocol !== "https:" ||
        url.port ||
        url.username ||
        url.password ||
        !/(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(
          url.hostname,
        )
      )
        continue;
      await webpush.sendNotification(
        sub,
        JSON.stringify({
          body:
            data.lang === "en"
              ? n + " upcoming reminders"
              : "มี " + n + " รายการในช่วง 7 วันข้างหน้า",
        }),
        { TTL: 43200, timeout: 15000 },
      );
    } catch (err) {
      if (![404, 410].includes(err.statusCode)) failed = true;
    }
  }
if (failed) throw Error("Push delivery failed");
console.log("Digest processed");
