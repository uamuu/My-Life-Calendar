import { CalculationMethod, PrayerTimes, Coordinates } from "adhan";
import { day, shift } from "./core.js";
const names = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Bangkok",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export function prayerSchedule(
  d,
  location = [13.76, 100.5],
  method = "Singapore",
) {
  const params =
    method === "MuslimWorldLeague"
      ? CalculationMethod.MuslimWorldLeague()
      : CalculationMethod.Singapore();
  const [year, month, date] = d.split("-").map(Number);
  const times = new PrayerTimes(
    new Coordinates(...location.map(Number)),
    new Date(year, month - 1, date, 12),
    params,
  );
  return names.map((name, i) => ({ i, at: times[name].getTime() }));
}
export function nextPrayer(d, point, method, now) {
  return [
    ...prayerSchedule(d, point, method),
    ...prayerSchedule(shift(d, 1), point, method),
  ].find((x) => x.at > now);
}
export function prayerPanel(date, t, fmt) {
  const point =
    JSON.parse(localStorage.getItem("life-weather") || "null") || undefined;
  const method = localStorage.getItem("prayer-method") || "Singapore";
  const times = prayerSchedule(date, point, method);
  const next = nextPrayer(day(), point, method, Date.now());
  const labels = t(
    ["ซุบฮิ", "ซุฮ์ริ", "อัศริ", "มัฆริบ", "อิชาอ์"],
    ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"],
  );
  const title = t("เวลาละหมาด", "Prayer times");
  return `<section class="prayers"><h3>☾ &nbsp;${title}<button data-do="locate">${point ? t("ตำแหน่งของฉัน", "My location") : t("กรุงเทพฯ", "Bangkok")} ⌖</button></h3>
 <small>${fmt(date)} · ${t("เวลาไทย", "Bangkok time")}</small>
 <div class="prayer-grid">${times.map(({ at, i }) => `<span class="${at === next?.at ? "up-next" : ""}"><small>${labels[i]}</small><b>${Number.isFinite(at) ? clock.format(at) : "—"}</b></span>`).join("")}</div>
 ${next ? `<div class="next-time">${t("ถัดไป", "Next")} · ${labels[next.i]} ${day(new Date(next.at)) !== day() ? t("พรุ่งนี้", "tomorrow") : ""} ${clock.format(next.at)} <time id="prayer-clock" data-at="${next.at}"></time></div>` : ""}
 <details id="method"><summary>${t("เวลาโดยประมาณ", "Estimated")} · ${method === "Singapore" ? "Singapore" : "Muslim World League"}</summary>
 <small>${t("โปรดตรวจเวลาอีกครั้งกับมัสยิดในพื้นที่", "Check times with your local mosque.")}</small>
 <select aria-label="Prayer calculation" id="calculation"><option value="Singapore">Singapore · 20° / 18°</option><option value="MuslimWorldLeague" ${method === "MuslimWorldLeague" ? "selected" : ""}>Muslim World League · 18° / 17°</option></select></details></section>`;
}
export function tickPrayer() {
  const el = document.querySelector("#prayer-clock");
  if (!el) return;
  const seconds = Math.ceil((Number(el.dataset.at) - Date.now()) / 1000);
  if (seconds <= 0) return true;
  el.textContent = [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
