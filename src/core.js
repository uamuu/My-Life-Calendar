export function day(date = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Bangkok" }).format(
    date,
  );
}
export function shift(d, n, months = 0) {
  const x = new Date(d + "T12:00:00Z");
  if (months) {
    const a = x.getUTCDate();
    x.setUTCDate(1);
    x.setUTCMonth(x.getUTCMonth() + months);
    x.setUTCDate(
      Math.min(
        a,
        new Date(
          Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0),
        ).getUTCDate(),
      ),
    );
  }
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}
export const weekday = (d) => new Date(d).getUTCDay();
export const weekdays = [1, 2, 3, 4, 5];
export const sixDays = [...weekdays, 6];
// One-off New Year closure. Never apply it to ordinary countdowns.
export const internshipBreak = [
  "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03",
];
export function count(start, end, work, holidays = [], days = weekdays) {
  if (end <= start) return 0;
  const n = (Date.parse(end) - Date.parse(start)) / 86400000;
  if (!work) return n;
  const selected = new Set(days);
  let total = Math.floor(n / 7) * selected.size;
  for (let i = 1; i <= n % 7; i++)
    if (selected.has((weekday(start) + i) % 7)) total++;
  for (const h of new Set(holidays))
    if (h > start && h <= end && selected.has(weekday(h))) total--;
  return total;
}
export function onDuty(x, d, holidays) {
  return (
    x.kind === "internship" &&
    d >= x.start &&
    d <= x.date &&
    x.days.includes(weekday(d)) &&
    !internshipBreak.includes(d) &&
    !holidays.includes(d)
  );
}
export function progress(x, today, holidays) {
  holidays = holidays.concat(internshipBreak);
  const before = shift(x.start, -1);
  const total = count(before, x.date, true, holidays, x.days);
  const left = count(
    today < before ? before : today,
    x.date,
    true,
    holidays,
    x.days,
  );
  return { total, left };
}
export function merge(local, remote) {
  const map = new Map(local.map((x) => [x.id, x]));
  for (const { id, rev, body } of remote) {
    const old = map.get(id);
    if (old?.dirty) {
      if (old.rev !== rev) {
        if (old.token === body.token)
          map.set(id, { ...body, id, rev, dirty: false });
        else
          map.set(id, { ...old, conflict: { ...body, id, rev, dirty: false } });
      }
    } else map.set(id, { ...body, id, rev, dirty: false });
  }
  return [...map.values()];
}
export function reminders(rows, today) {
  const end = shift(today, 7);
  return rows
    .filter(
      (x) =>
        !x.deleted &&
        !x.done &&
        x.date >= today &&
        x.date <= end &&
        (x.remind ||
          x.star ||
          ["countdown", "holiday", "goal", "memory", "internship"].includes(
            x.kind,
          )),
    )
    .sort((a, b) =>
      (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")),
    );
}
