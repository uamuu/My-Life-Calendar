export const leads = ["", "5", "30", "60", "1440"];
export const leadLabels = (t) =>
  t(
    ["ไม่เตือน", "5 นาที", "30 นาที", "1 ชั่วโมง", "1 วัน"],
    ["Off", "5 minutes", "30 minutes", "1 hour", "1 day"],
  );
export function alarmAt(x) {
  if (
    x.deleted ||
    x.done ||
    !x.lead ||
    !leads.includes(x.lead) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time)
  )
    return NaN;
  return (
    Date.parse(x.date + "T" + x.time + ":00+07:00") - Number(x.lead) * 60000
  );
}
export function due(x, now) {
  const at = alarmAt(x);
  return now >= at && now < Math.min(at + 600000, at + Number(x.lead) * 60000);
}
export async function checkAlarms(rows, t, notify) {
  const now = Date.now();
  const pending = rows.filter((x) => due(x, now));
  if (!pending.length) return;
  await navigator.locks.request("calendar-notice", async () => {
    const sent = JSON.parse(localStorage.getItem("life-sent") || "{}");
    const fresh = pending.filter((x) => sent[x.id] !== alarmAt(x));
    if (!fresh.length) return;
    for (const x of fresh) sent[x.id] = alarmAt(x);
    for (const key of Object.keys(sent))
      if (sent[key] < now - 86400000) delete sent[key];
    localStorage.setItem("life-sent", JSON.stringify(sent));
    const x = fresh[0];
    notify(fresh.map((item) => item.time + " · " + item.title).join(" / "));
    if (
      "Notification" in window &&
      Notification.permission === "granted" &&
      "serviceWorker" in navigator
    ) {
      const sw = await navigator.serviceWorker.getRegistration();
      if (sw)
        await sw.showNotification("Calendar with U", {
          body: t("มีนัดหมายเวลา ", "Upcoming appointment at ") + x.time,
          tag: "event-" + x.id,
          icon: "./heart-192.png",
        });
    }
  });
}
const stamp = (d) =>
  new Date(d)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.000Z/, "Z");
export function calendarFile(x) {
  const at = alarmAt(x) + Number(x.lead) * 60000;
  const title = x.title.replace(/([\\,;])/g, "\\$1").replace(/[\r\n]+/g, "\\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Calendar with U//TH",
    "BEGIN:VEVENT",
    "UID:" + x.id + "@calendar-with-u",
    "DTSTAMP:" + stamp(Date.now()),
    "DTSTART:" + stamp(at),
    "SUMMARY:" + title,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Calendar with U",
    "TRIGGER:-PT" + x.lead + "M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const bytes = new TextEncoder();
  return (
    lines
      .map((line) => {
        let folded = "",
          n = 0;
        for (const ch of line) {
          const size = bytes.encode(ch).length;
          if (n + size > 75) {
            folded += "\r\n ";
            n = 1;
          }
          folded += ch;
          n += size;
        }
        return folded;
      })
      .join("\r\n") + "\r\n"
  );
}
export function downloadAlarm(x) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([calendarFile(x)], { type: "text/calendar;charset=utf-8" }),
  );
  a.download = "calendar-" + x.date + ".ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
