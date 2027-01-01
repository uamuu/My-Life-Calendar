import { prayerPanel, tickPrayer } from "./prayer";
import {
  alarmAt,
  checkAlarms,
  downloadAlarm,
  leads,
  leadLabels,
} from "./alarms";
import { forecast, locate } from "./weather";
import { holidaysForYear, thaiDays } from "./dates";
import { phoneButton, togglePhone } from "./phone";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/ibm-plex-sans-thai/thai-400.css";
import "@fontsource/ibm-plex-sans-thai/thai-600.css";
import "./style.css";
import {
  createIcons,
  Bell,
  LayoutDashboard,
  CalendarDays,
  Hourglass,
  Smile,
  BookOpen,
  Route,
  Settings,
  Plus,
  ChevronRight,
  ChevronLeft,
  CloudCheck,
  HardDrive,
  X,
  Target,
  Menu,
  Trash2,
  Check,
  LogOut,
  Share2,
  CalendarPlus,
  Search,
  Palette,
} from "lucide";
import { dailyCard, flip } from "./daily";
import {
  weekdays,
  sixDays,
  internshipBreak,
  onDuty,
  progress,
  reminders,
  day,
  shift,
  weekday,
  count,
} from "./core";
import {
  cloud,
  rememberDevice,
  choosePersistence,
  preview,
  openStore,
  write,
  sync,
  getImage,
  encode,
  all,
} from "./store";
import { landscape } from "./art";
const $ = (q) => document.querySelector(q),
  app = $("#app"),
  modal = $("dialog");
const icons = () =>
  createIcons({
    icons: {
      Bell,
      LayoutDashboard,
      CalendarDays,
      Hourglass,
      Smile,
      BookOpen,
      Route,
      Settings,
      Plus,
      ChevronRight,
      ChevronLeft,
      CloudCheck,
      HardDrive,
      X,
      Target,
      Menu,
      Trash2,
      Check,
      LogOut,
      Share2,
      CalendarPlus,
      Search,
      Palette,
    },
  });
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const icon = (name) => (name ? ' <i data-lucide="' + name + '"></i> ' : "");
const btn = (action, label = "", symbol = "", cls = "") =>
  `<button type="button" class="${cls}" data-do="${esc(action)}" aria-label="${esc(label || symbol || action)}">${icon(symbol)}${label}</button>`;
const uuid = () => crypto.randomUUID();
let account,
  originalOwner = preview,
  shared = [];
let today = day(),
  date = today,
  view = 0,
  items = [],
  prefs = {},
  ready = false,
  busy = false,
  status = "",
  timer,
  query = "",
  channel;
const t = (th, en) => (prefs.lang === "en" ? en : th);
const pages = [
  "home",
  "calendar",
  "countdown",
  "mood",
  "journal",
  "timeline",
  "appearance",
  "settings",
  "notifications",
];
const symbols = [
  "layout-dashboard",
  "calendar-days",
  "hourglass",
  "smile",
  "book-open",
  "route",
  "palette",
  "settings",
  "bell",
];
const titles = () =>
  t(
    [
      "ภาพรวม",
      "ปฏิทิน",
      "นับถอยหลัง",
      "อารมณ์",
      "บันทึก",
      "เส้นทางชีวิต",
      "รูปลักษณ์",
      "ตั้งค่า",
      "การแจ้งเตือน",
    ],
    [
      "Overview",
      "Calendar",
      "Countdown",
      "Mood",
      "Journal",
      "Life timeline",
      "Appearance",
      "Settings",
      "Notifications",
    ],
  );
const types = () => ({
  ...(originalOwner ? { internship: t("ฝึกงาน", "Internship") } : {}),
  event: t("กิจกรรม", "Event"),
  holiday: t("วันหยุด", "Holiday"),
  goal: t("เป้าหมาย", "Goal"),
  countdown: titles()[2],
  journal: titles()[4],
  memory: t("เหตุการณ์สำคัญ", "Milestone"),
});
const colors = [
  "#ffb600",
  "#3385ff",
  "#e7b66a",
  "#9ec6a5",
  "#93b5da",
  "#b5a2db",
  "#df9186",
  "#9ccbc8",
];
const moods = () =>
  t(
    ["สดใส", "สงบ", "เฉย ๆ", "เศร้า", "เครียด"],
    ["Joyful", "Calm", "Okay", "Sad", "Stressed"],
  );
const face = (i) =>
  `<svg viewBox="0 0 36 36" width="35" height="35" aria-hidden="true"><circle cx="18" cy="18" r="17" fill="${[colors[0], ...colors.slice(3)][i]}"/><g stroke="#242120" fill="none" stroke-width="2" stroke-linecap="round"><path d="${i === 1 ? "M10 15q2 3 4 0m8 0q2 3 4 0" : i === 4 ? "M10 13l4 3m8 0l4 -3" : "M12 14v2m12 -2v2"}"/><path d="M12 23q6 ${[8, 4, 0, -6, -3][i]} 12 0"/></g></svg>`;
const fmt = (
  d,
  options = { day: "numeric", month: "short", year: "numeric" },
) =>
  new Intl.DateTimeFormat(t("th-TH", "en-GB"), {
    calendar: prefs.era === "ce" ? "gregory" : "buddhist",
    timeZone: "UTC",
    ...options,
  }).format(new Date(d));
const rows = () =>
  items
    .filter((x) => !x.deleted && x.id !== "prefs")
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
const find = (id) => items.find((x) => x.id === id);
const extras = (d) =>
  holidaysForYear(d.slice(0, 4), prefs.lang === "en").filter(
    (x) => prefs[x.group] !== "off",
  );
const upcoming = () =>
  reminders(
    [
      ...rows(),
      ...[...new Set([today.slice(0, 4), shift(today, 7).slice(0, 4)])].flatMap(
        extras,
      ),
    ],
    today,
  );
const holidays = (first = today, last = first) =>
  rows()
    .filter((x) => x.kind === "holiday")
    .map((x) => x.date)
    .concat(prefs.excludeThai === "yes" ? thaiDays(first, last) : []);
function at(d) {
  const off = holidays(d);
  return [...rows(), ...extras(d)].flatMap((x) =>
    x.kind === "internship"
      ? onDuty(x, d, off)
        ? [{ ...x, date: d }]
        : []
      : x.date === d && x.kind !== "mood"
        ? [x]
        : [],
  );
}
function ring(total, left) {
  const pct = total ? Math.round(((total - left) * 100) / total) : 0;
  return `<span class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="41"/><circle cx="50" cy="50" r="41" pathLength="100" stroke-dasharray="${pct} 100"/></svg><b>${pct}%</b></span>`;
}
const defaultHeading = () => t("เป้าหมายประจำเดือน", "Monthly goals");
function monthlyGoals(list) {
  const month = date.slice(0, 7);
  const plans = list.filter(
    (x) => x.kind === "goal" && x.date.startsWith(month),
  );
  const finished = plans.filter((x) => x.done).length;
  const controls = `<div class="goal-month">
    ${btn("goal-prev", t("ก่อนหน้า", "Previous"), "chevron-left")}
    <b>${fmt(date, { month: "long", year: "numeric" })}</b>
    ${btn("goal-next", t("ถัดไป", "Next"), "chevron-right")}
    </div><div class="goal-month"><small>${t("สำเร็จ", "Completed")} ${finished} / ${plans.length}</small>
    ${btn("goal-heading", t("เปลี่ยนชื่อหัวข้อ", "Rename heading"), "", "outline")}</div>`;
  const content = plans
    .map((x) => {
      const target = x.target || 100,
        amount = x.done ? target : x.amount || 0;
      return `<div class="goal-row"><button class="entry schedule" data-do="edit:${x.id}">
    ${ring(target, target - amount)}<span><b>${esc(x.title)}</b><small>${amount} / ${target} ${esc(x.unit)} · ${x.start ? fmt(x.start) + " – " : ""}${fmt(x.date)}</small></span></button>
    <button class="outline" role="checkbox" aria-checked="${!!x.done}" aria-label="${esc(x.title)}" data-do="goal-done:${x.id}">${x.done ? "✓" : "○"}</button></div>`;
    })
    .join("");
  return card(
    esc(prefs.goalHeading || defaultHeading()),
    controls +
      (content ||
        btn(
          "new:goal",
          t("เพิ่มเป้าหมายเดือนนี้", "Add a goal this month"),
          "plus",
          "outline",
        )),
    "new:goal",
    "target",
  );
}
function internships(list) {
  const plans = list.filter((x) => x.kind === "internship");
  return card(
    t("ตารางฝึกงาน", "Internship schedule"),
    plans
      .map((x) => {
        const { total, left } = progress(x, today, holidays(x.start, x.date));
        return `<button class="entry schedule" data-do="edit:${x.id}">${ring(total, left)}<span><b>${esc(x.title)}</b><small>${fmt(x.start)} – ${fmt(x.date)}</small><small>${x.days.map((d) => fmt(shift("2024-01-07", d), { weekday: "short" })).join(" · ")}</small>${x.start <= internshipBreak[3] && x.date >= internshipBreak[0] ? `<small>${t("หยุดปีใหม่", "New Year break")} · ${fmt(internshipBreak[0])} – ${fmt(internshipBreak[3])}</small>` : ""}<small>${t("ผ่านแล้ว " + (total - left) + " วัน", total - left + " days elapsed")}</small><progress hidden value="${total - left}" max="${total || 1}"></progress><small>${t("เหลือ " + left + " จาก " + total + " วัน · ไม่รวมวันนี้", left + " of " + total + " days left · excludes today")}</small></span>${icon("chevron-right")}</button>`;
      })
      .join("") ||
      btn(
        "new:internship",
        t("กำหนดวันเริ่มและวันสิ้นสุด", "Set start and end dates"),
        "calendar-plus",
        "outline",
      ),
    "new:internship",
    "calendar-days",
  );
}
const mood = (d) => rows().find((x) => x.id === "m-" + d);
const empty = (msg) =>
  `<p class="empty">${msg || t("ยังไม่มีรายการ", "Nothing here yet")}</p>`;
function notice(msg) {
  const target = modal.open ? modal.querySelector("output") : $("body>output");
  target.textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => (target.textContent = ""), 6000);
}
function fail(err) {
  console.error(err?.code || err?.name);
  const msg = t(
    "ทำรายการไม่สำเร็จ ตรวจข้อมูล พื้นที่เก็บข้อมูล และการเชื่อมต่อ",
    "Could not complete. Check input, storage and connection.",
  );
  if (modal.open) modal.querySelector("output").textContent = msg;
  else notice(msg);
}
const lock = (fn) => navigator.locks.request("life-store", fn);
function snapshotId(row) {
  return row?.token;
}
async function save(changes, base = items) {
  await lock(async () => {
    const current = await all();
    for (const x of changes) {
      const old = current.find((y) => y.id === x.id);
      if (
        snapshotId(old) !== snapshotId(base.find((y) => y.id === x.id)) ||
        (old?.conflict && !x.resolve)
      )
        throw Error("Changed");
      x.rev = x.resolve ?? old?.rev ?? 0;
      delete x.resolve;
      delete x.conflict;
      x.token = uuid();
      x.dirty = true;
    }
    await write(changes);
    items = await all();
  });
  modal.close();
  render();
  notice(t("บันทึกแล้ว", "Saved"));
  channel.postMessage(1);
  refresh();
}
async function refresh() {
  if (!ready || busy || !cloud || !navigator.onLine) {
    showStatus();
    return;
  }
  busy = true;
  status = t("กำลังซิงก์", "Syncing");
  showStatus();
  try {
    await lock(async () => {
      items = await sync();
      const result = await cloud.rpc("shared_events");
      shared = Array.isArray(result.data) ? result.data : [];
    });
    status = "";
    if (!modal.open && !$("input:focus,select:focus,details[open],nav.open"))
      render();
  } catch {
    status = t("ซิงก์ไม่ได้ · ลองอีกครั้ง", "Sync failed · Retry");
  } finally {
    busy = false;
    showStatus();
  }
}
function showStatus() {
  if ($("#status"))
    $("#status").innerHTML =
      icon(cloud ? "cloud-check" : "hard-drive") +
      (!cloud
        ? t("เฉพาะเครื่องนี้", "Local only")
        : !navigator.onLine
          ? t("ออฟไลน์", "Offline")
          : status ||
            (items.some((x) => x.dirty)
              ? t("รอซิงก์", "Pending")
              : t("ซิงก์แล้ว", "Synced")));
}
function listing(list, days = false) {
  return (
    list
      .map((x) => {
        const n = count(
          today,
          x.date,
          x.work,
          x.work ? holidays(today, x.date) : [],
          x.days,
        );
        return `<button class="entry" data-do="edit:${x.id}"><i style="background:${x.color}"></i><span><b>${x.done ? "✓ " : ""}${esc(x.title)}</b><small>${fmt(x.date)} ${esc(x.time)} · ${esc(x.category || types()[x.kind])}${x.lead ? " · " + t("เตือนก่อน ", "Alert ") + leadLabels(t)[leads.indexOf(x.lead)] : ""}</small></span>${days ? `<strong>${x.date < today ? t("ผ่านแล้ว", "Past") : n + " " + (x.work ? t("วันทำงาน", "workdays") : t("วัน", "days"))}</strong>` : icon("chevron-right")}</button>`;
      })
      .join("") || empty()
  );
}
function card(title, content, action, ic) {
  return `<section><h3>${icon(ic)}${title}${action ? btn(action, "", "plus") : ""}</h3>${content}</section>`;
}
function feelings(d) {
  return `<div class="faces">${moods()
    .map(
      (m, i) =>
        `<button data-do="feel:${i}" class="${mood(d)?.index === i ? "chosen" : ""}">${face(i)}<small>${m}</small></button>`,
    )
    .join("")}</div>`;
}
function calendar(isMood = false) {
  const first = date.slice(0, 8) + "01",
    mode = isMood ? 0 : view;
  const start = mode
    ? shift(date, -weekday(date))
    : shift(first, -weekday(first));
  const size = mode
    ? 7
    : Math.ceil(
        (weekday(first) + Number(shift(shift(first, 0, 1), -1).slice(-2))) / 7,
      ) * 7;
  let cells = "";
  for (let i = 0; i < size; i++) {
    const d = shift(start, i),
      events = at(d).concat(
        shared
          .filter((s) => s.event_date === d)
          .map((s) => ({ title: "↗ " + s.title, color: "var(--gold)" })),
      ),
      m = mood(d);
    cells += `<button data-do="day:${d}" class="cell ${d === today ? "today" : ""} ${d === date ? "selected" : ""} ${!mode && d.slice(0, 7) !== date.slice(0, 7) ? "dim" : ""}"><span>${Number(d.slice(-2))}</span>${
      isMood
        ? m
          ? face(m.index)
          : ""
        : `<div>${events
            .slice(0, 2)
            .map((x) => `<em style="--color:${x.color}">${esc(x.title)}</em>`)
            .join(
              "",
            )}${events.length > 2 ? "+" + (events.length - 2) : ""}</div>`
    }</button>`;
  }
  return `<section class="calendar"><div class="bar"><h2>${fmt(date, mode === 2 ? undefined : { month: "long", year: "numeric" })}</h2>${btn("prev", "", "chevron-left")}${btn("next", "", "chevron-right")}${btn("today", t("วันนี้", "Today"), "", "outline")}${
    isMood
      ? ""
      : `<div class="tabs">${t(
          ["เดือน", "สัปดาห์", "วัน"],
          ["Month", "Week", "Day"],
        )
          .map((m, i) => btn("view:" + i, m, "", mode === i ? "active" : ""))
          .join("")}</div>`
  }</div>
${mode === 2 ? listing(at(date)) : `<div class="grid">${Array.from({ length: 7 }, (_, i) => "<small>" + fmt(shift("2024-01-07", i), { weekday: "short" }) + "</small>").join("")}${cells}</div>`}
${
  mode === 1
    ? Array.from({ length: 7 }, (_, i) => shift(start, i))
        .map((d) => (at(d).length ? listing(at(d)) : ""))
        .join("")
    : ""
}${
    isMood
      ? ""
      : shared
          .filter((s) => s.event_date === date)
          .map(sharedLine)
          .join("")
  }</section>`;
}
function content(p) {
  if (p === 8) {
    const list = upcoming();
    const hint = t(
      "วันสำคัญ วันหยุด เป้าหมาย และกิจกรรมที่เลือกให้เตือน ตั้งแต่วันนี้ถึงอีก 7 วัน",
      "Important dates, holidays, goals and reminders for today and the next 7 days",
    );
    return (
      dailyCard(today, t) +
      (originalOwner ? phoneButton(t) : "") +
      '<p class="hint">' +
      hint +
      "</p>" +
      (list.length
        ? Array.from(new Set(list.map((x) => x.date)), (d) => {
            const n = count(today, d);
            return card(
              (!n
                ? t("วันนี้", "Today")
                : n === 1
                  ? t("พรุ่งนี้", "Tomorrow")
                  : t("อีก " + n + " วัน", "In " + n + " days")) +
                " · " +
                fmt(d),
              listing(list.filter((x) => x.date === d)),
              null,
              "bell",
            );
          }).join("")
        : card(
            t("ยังไม่มีวันสำคัญในช่วงนี้", "No upcoming reminders"),
            btn(
              "new:countdown",
              t("เพิ่มวันสำคัญ", "Add important date"),
              "plus",
              "outline",
            ),
            null,
            "bell",
          ))
    );
  }

  const list = rows(),
    future = list.filter((x) => x.kind === "countdown" && x.date >= today);
  const daily = card(
    fmt(date, { weekday: "long", day: "numeric", month: "short" }),
    listing(at(date)) +
      shared
        .filter((s) => s.event_date === date)
        .map(sharedLine)
        .join(""),
    "new:event",
    "calendar-days",
  );
  const feeling = card(
    date === today ? t("วันนี้รู้สึกอย่างไร", "How do you feel?") : fmt(date),
    feelings(date),
    null,
    "smile",
  );
  const goals = card(
    t("เป้าหมาย", "Goals"),
    listing(list.filter((x) => x.kind === "goal" && !x.done)),
    "new:goal",
    "target",
  );
  const coming = card(
    t("วันสำคัญที่ใกล้ถึง", "Coming up"),
    listing(future, true),
    "new:countdown",
    "hourglass",
  );
  if (p <= 3) {
    if (p === 2)
      return (
        (originalOwner ? internships(list) : monthlyGoals(list)) +
        card(
          titles()[2],
          listing(
            list.filter((x) => x.kind === "countdown"),
            true,
          ),
          "new:countdown",
          "hourglass",
        ) +
        card(
          t("วันหยุดที่ไม่นับเป็นวันทำงาน", "Holidays excluded from workdays"),
          listing(list.filter((x) => x.kind === "holiday")),
          "new:holiday",
        )
      );
    const plans = originalOwner
      ? internships(list.filter((x) => x.date >= today)) + goals
      : monthlyGoals(list);
    const stats = moods()
      .map(
        (m, i) =>
          `<p>${face(i)} ${m} · ${list.filter((x) => x.kind === "mood" && x.index === i && x.date.startsWith(date.slice(0, 7))).length}</p>`,
      )
      .join("");
    if (p === 0)
      return `<div class="overview">
      <div class="planner">${calendar()}<div class="plans">${plans}${coming}</div></div>
      <aside class="agenda"><div class="day-list">${daily}${feeling}</div>${prayerPanel(date, t, fmt)}${dailyCard(today, t)}</aside>
    </div>`;
    return `<div class="layout"><div>${calendar(p === 3)}</div><aside>${p === 3 ? card(fmt(date), feelings(date)) + card(t("ภาพรวมเดือนนี้", "Monthly summary"), stats) : daily + feeling}</aside></div>`;
  }
  if (p === 4)
    return card(
      titles()[4],
      `<input id="search" type="search" placeholder="${t("ค้นหาความทรงจำ…", "Search memories…")}" value="${esc(query)}"><div id="results">${journals()}</div>`,
      "new:journal",
      "book-open",
    );
  if (p === 5)
    return (
      card(
        titles()[5],
        '<div class="timeline">' +
          listing(
            list.filter(
              (x) => ["memory", "goal", "countdown"].includes(x.kind) || x.star,
            ),
          ) +
          "</div>",
        "new:memory",
        "route",
      ) + goals
    );
  return (
    card(
      p === 7 ? t("ภาษาและปฏิทิน", "Language and calendar") : titles()[p],
      `<form id="prefs">${p === 6 ? select("theme", t("ธีม", "Theme"), ["night", "morning", "day", "sunset", "auto"], t(["กลางคืน", "เช้า", "กลางวัน", "พระอาทิตย์ตก", "ตามเวลา"], ["Night", "Morning", "Day", "Sunset", "Automatic"]), prefs.theme || "auto") : select("lang", "ภาษา / Language", ["th", "en"], ["ไทย", "English"], prefs.lang) + select("era", t("ปี", "Year"), ["be", "ce"], ["พ.ศ. / BE", "ค.ศ. / CE"], prefs.era) + "<p>Asia/Bangkok · UTC+7</p>" + ["thai", "islam", "excludeThai"].map((k, i) => select(k, t(["วันสำคัญไทย", "วันสำคัญอิสลาม (ประมาณการ)", originalOwner ? "หักวันหยุดไทยจากวันทำงานและฝึกงาน" : "หักวันหยุดไทยจากวันทำงาน"][i], ["Thai dates", "Islamic dates (estimated)", "Exclude Thai holidays from working days"][i]), i === 2 ? ["no", "yes"] : ["on", "off"], i === 2 ? t(["ไม่หัก", "หัก"], ["No", "Yes"]) : t(["แสดง", "ซ่อน"], ["Show", "Hide"]), prefs[k])).join("") + "<small>" + t("อิงวันสำคัญและวันหยุดธนาคาร 2569–70 ปีอื่นแสดงวันคงที่ • วันอิสลามใช้ปฏิทินอุมมุลกุรอ โปรดยึดประกาศจุฬาราชมนตรี", "Thai dates and bank holidays 2026–27, fixed dates otherwise. Umm al-Qura estimates, check local announcements.") + "</small>"}<button class="gold">${t("บันทึก", "Save")}</button></form>`,
      null,
      symbols[p],
    ) +
    (p === 7
      ? `<aside class="account-settings">${card(t("บัญชีของฉัน", "My account"), btn("profile", t("แก้ไขโปรไฟล์", "Edit profile"), "settings") + sharingButton() + (cloud ? btn("logout", t("ออกจากระบบ", "Log out"), "log-out") : ""))}` +
        card(
          t("ข้อมูลสำรอง", "Backup"),
          btn("export", "Export JSON", "", "outline") +
            ' <label>Import JSON<input id="import" type="file" accept=".json"></label>',
        ) +
        "</aside>"
      : "")
  );
}
function journals() {
  return listing(
    rows()
      .reverse()
      .filter(
        (x) =>
          x.kind === "journal" &&
          [x.title, x.note, x.date]
            .join(" ")
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
  );
}
function bottomBar(p) {
  const link = (i) =>
    `<a href="#${pages[i]}" ${p === i ? 'aria-current="page"' : ""}>${icon(symbols[i])}${titles()[i]}</a>`;
  return `<div class="dock" role="navigation" aria-label="${t("ทางลัด", "Shortcuts")}">${link(0)}${link(1)}${btn("quick", "", "plus", "fab")}${link(4)}<button class="mobile" data-do="menu">${icon("menu")}${t("เพิ่มเติม", "More")}</button></div>`;
}
const validAvatar = (value) =>
  typeof value === "string" &&
  value.length <= 150000 &&
  /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value);
function avatar(value, name) {
  return validAvatar(value)
    ? `<img class="avatar" alt="" src="${value}">`
    : `<span class="avatar">${esc(Array.from(name || "U")[0])}</span>`;
}
function profileButton() {
  return `<button class="profile" data-do="profile" aria-label="${t("แก้ไขโปรไฟล์", "Edit profile")}">${avatar(prefs.avatar, prefs.displayName)}<b>${esc(prefs.displayName || t("โปรไฟล์ของฉัน", "My profile"))}</b><small>${t("แก้ไขโปรไฟล์", "Edit profile")}</small></button>`;
}
function editProfile() {
  const base = items,
    current = prefs;
  let photo = current.avatar || "";
  popup(
    t("แก้ไขโปรไฟล์", "Edit profile"),
    `<form id="profile">
    <div id="portrait"></div>
    <label>${t("ชื่อที่แสดง", "Display name")}<input name="displayName" maxlength="50" autocomplete="nickname" value="${esc(current.displayName)}"></label>
    <label>${t("เลือกรูปโปรไฟล์", "Choose photo")} · JPG, PNG, WebP ≤ 5 MB<input type="file" accept="image/jpeg,image/png,image/webp"></label>
    <button type="button" class="outline" id="remove-avatar">${t("นำรูปออก", "Remove photo")}</button>
    <small>${t("ชื่อและรูปนี้เห็นเฉพาะคุณในบัญชีนี้", "Only you can see this profile.")}</small>
    <button class="gold">${t("บันทึก", "Save")}</button></form>`,
  );
  const form = $("#profile"),
    input = form.querySelector("[type=file]"),
    submit = form.querySelector(".gold"),
    remove = $("#remove-avatar");
  function previewPhoto() {
    form.querySelector("#portrait").innerHTML = avatar(
      photo,
      form.elements.displayName.value.trim(),
    );
    remove.hidden = !photo;
  }
  previewPhoto();
  form.elements.displayName.oninput = previewPhoto;
  remove.onclick = () => {
    photo = "";
    input.value = "";
    previewPhoto();
  };
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    input.disabled = remove.disabled = submit.disabled = true;
    let bitmap;
    try {
      if (
        file.size > 5242880 ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      )
        throw Error();
      bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas"),
        size = Math.min(bitmap.width, bitmap.height);
      canvas.width = canvas.height = 256;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 256, 256);
      ctx.drawImage(
        bitmap,
        (bitmap.width - size) / 2,
        (bitmap.height - size) / 2,
        size,
        size,
        0,
        0,
        256,
        256,
      );
      const result = canvas.toDataURL("image/jpeg", 0.86);
      if (!validAvatar(result)) throw Error();
      photo = result;
      previewPhoto();
    } catch {
      input.value = "";
      if (form.isConnected)
        notice(
          t(
            "เลือกรูป JPG, PNG หรือ WebP ไม่เกิน 5 MB",
            "Choose JPG, PNG or WebP up to 5 MB",
          ),
        );
    } finally {
      bitmap?.close();
      input.disabled = remove.disabled = submit.disabled = false;
    }
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      await save(
        [
          {
            ...current,
            id: "prefs",
            displayName: form.elements.displayName.value.trim(),
            avatar: photo,
          },
        ],
        base,
      );
    } catch (err) {
      fail(err);
      submit.disabled = false;
    }
  };
}
function sharingButton() {
  if (!cloud) return "";
  const label =
    t("แชร์กิจกรรม", "Share events") +
    (shared.length ? " (" + shared.length + ")" : "");
  return `<button class="share-action" data-do="sharing" title="${label}" aria-label="${label}">${icon("share-2")}<span>${label}</span></button>`;
}
function sidebar(p, badge) {
  const groups = [
    [t("วางแผน", "Plan"), [0, 1, 2, 8]],
    [t("เรื่องราวของฉัน", "My life"), [3, 4, 5]],
    [t("ระบบ", "Preferences"), [6, 7]],
  ];
  return `<nav><div class="brand"><img class="wordmark" src="./calendar-heart.svg" alt="Calendar with U"></div>
  ${groups.map(([name, links]) => `<div class="nav-group"><small>${name}</small>${links.map((i) => `<a ${p === i ? 'class="active" aria-current="page"' : ""} href="#${pages[i]}">${icon(symbols[i])}${titles()[i]}${i === 8 ? badge : ""}</a>`).join("")}</div>`).join("")}
  <button id="status" data-do="sync"></button></nav>`;
}
function render() {
  if (!ready) return;
  prefs = find("prefs") || {};
  let p = Math.max(0, pages.indexOf(location.hash.slice(1)));
  let hour = (new Date().getUTCHours() + 7) % 24;
  document.body.dataset.theme =
    !prefs.theme || prefs.theme === "auto"
      ? hour >= 6 && hour < 18
        ? "day"
        : "night"
      : prefs.theme;
  document.documentElement.lang = prefs.lang || "th";
  const alerts = upcoming();
  const badge = alerts.length ? "<sup>" + alerts.length + "</sup>" : "";
  const addAction = btn(
    "new:" +
      ([
        "event",
        "event",
        "countdown",
        "event",
        "journal",
        "memory",
        null,
        null,
        "countdown",
      ][p] || "event"),
    p === 4 ? t("เขียนบันทึก", "Write") : t("เพิ่มรายการ", "Add entry"),
    "plus",
    "gold",
  );
  app.innerHTML = `${sidebar(p, badge)}<main><header>
  ${btn("menu", "", "menu", "mobile")}<h2>${titles()[p]}</h2>
  ${[0, 1].includes(p) ? sharingButton() : ""}
  <a class="alerts" href="#notifications" aria-label="${titles()[8]} (${alerts.length})">${icon("bell")}${badge}</a>
  ${[6, 7].includes(p) ? "" : addAction}
  ${profileButton()}
  </header>${items
    .filter((x) => x.conflict)
    .map((x) =>
      btn(
        "resolve:" + x.id,
        t("แก้ไขข้อมูลชนกัน", "Resolve conflict") + " · " + esc(x.title || x.id),
        "",
        "outline",
      ),
    )
    .join("")}
${p === 0 ? `<article><canvas></canvas><div><img class="mobile-logo" src="./calendar-heart.svg" alt="Calendar with U"><small>CALENDAR WITH U &nbsp; / &nbsp; ${fmt(date, { year: "numeric" })}</small><h1>${fmt(date, { weekday: "long", day: "numeric", month: "long" })}</h1><footer id="weather" aria-live="polite"></footer></div></article>` : ""}
${p === 7 ? `<div class="settings-layout">${content(p)}</div>` : content(p)}</main>${bottomBar(p)}`;
  tickPrayer();
  if ($("#calculation"))
    $("#calculation").onchange = (e) => {
      localStorage.setItem("prayer-method", e.target.value);
      render();
    };
  showStatus();
  icons();
  const grid = $(".calendar .grid");
  if (grid) {
    let start;
    grid.ontouchstart = (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    };
    grid.ontouchend = (e) => {
      const end = e.changedTouches[0];
      if (!start || !end || e.touches.length) return;
      const delta = end.clientX - start.clientX;
      if (
        Math.abs(delta) > 65 &&
        Math.abs(delta) > 2 * Math.abs(end.clientY - start.clientY)
      ) {
        if (e.cancelable) e.preventDefault();
        action(delta < 0 ? "next" : "prev").catch(fail);
      }
      start = null;
    };
  }
  if ($("canvas")) {
    landscape($("canvas"));
    forecast($("#weather"), date, t).catch(fail);
  }
  if ($("#prefs"))
    $("#prefs").onsubmit = (e) => {
      e.preventDefault();
      save([
        {
          ...prefs,
          id: "prefs",
          ...Object.fromEntries(new FormData(e.target)),
        },
      ]).catch(fail);
    };
  if ($("#search"))
    $("#search").oninput = (e) => {
      query = e.target.value;
      $("#results").innerHTML = journals();
      icons();
    };
  if ($("#import"))
    $("#import").onchange = (e) => restore(e.target.files[0]).catch(fail);
}
function select(name, label, keys, labels, value) {
  return `<label>${label}<select name="${name}">${keys.map((k, i) => `<option value="${k}" ${value === k ? "selected" : ""}>${labels[i]}</option>`).join("")}</select></label>`;
}
function popup(title, html) {
  modal.innerHTML = `<h2>${title}${btn("close", "", "x")}</h2>${html}<output></output>`;
  modal.showModal();
  icons();
}
function goalFields(x) {
  return `<div class="pair">
    <label>${t("วันเริ่มต้น", "Start date")}<input type="date" required name="start" min="1000-01-01" value="${esc(x.start || x.date.slice(0, 8) + "01")}"></label>
    <label>${t("หน่วย เช่น บาท เล่ม วัน", "Unit, e.g. books")}<input name="unit" maxlength="24" value="${esc(x.unit ?? "%")}"></label>
    <label>${t("จำนวนเป้าหมาย", "Target")}<input type="number" required name="targetAmount" min="1" max="9007199254740991" value="${esc(x.target || 100)}"></label>
    <label>${t("ทำได้แล้ว", "Progress")}<input type="number" required name="amount" min="0" value="${esc(x.amount || 0)}"></label>
  </div><small>${t("แสดงในเดือนที่สิ้นสุดเป้าหมาย", "Listed in the month of the end date")}</small>`;
}
function editor(x) {
  modal.original = x;
  const base = items;
  const check = (name, label) =>
    `<label><input type="checkbox" name="${name}" ${x[name] ? "checked" : ""}> ${label}</label>`;
  popup(
    x.id ? t("แก้ไขรายการ", "Edit entry") : t("เพิ่มรายการ", "New entry"),
    `<form id="edit">
<input required name="title" maxlength="160" placeholder="${t("ชื่อรายการ", "Title")}" value="${esc(x.title)}">
<div class="pair">${select("kind", t("ประเภท", "Type"), Object.keys(types()), Object.values(types()), x.kind)}
<label>${t("หมวดหมู่", "Category")}<input name="category" value="${esc(x.category)}"></label>
<label><span id="date-label">${t("วันที่", "Date")}</span><input required type="date" min="1000-01-01" max="9999-12-31" name="date" value="${x.date}"></label>
<label>${t("เวลา", "Time")}<input type="time" name="time" value="${esc(x.time)}"></label></div>
<div id="lead-picker">${select("lead", t("เตือนก่อนนัด", "Remind me before"), leads, leadLabels(t), x.lead)}<small>${t("ตั้งเวลาไทย • เมื่อปิดเว็บ ให้เพิ่มไฟล์นัดลงปฏิทินมือถือหลังบันทึก", "Bangkok time • For offline alerts, add the saved appointment to your phone calendar.")}</small>
${Number.isFinite(alarmAt(x)) ? btn("ics:" + x.id, t("เพิ่มนัดที่บันทึกไว้ลงปฏิทินมือถือ (.ics)", "Download saved reminder (.ics)"), "calendar-plus", "outline") : ""}</div>
<div class="swatches">${colors.map((c, i) => `<input type="radio" aria-label="${c}" name="color" style="background:${c}" value="${c}" ${(x.color || colors[0]) === c ? "checked" : ""}>`).join("")}</div>
<textarea name="note" rows="4" placeholder="${t("บันทึกเรื่องราว…", "Notes…")}">${esc(x.note)}</textarea>
<div id="special"></div>${check("remind", t("แจ้งเตือนในแอปล่วงหน้า 7 วัน", "Remind me in the app 7 days before"))}${check("star", t("แสดงบนเส้นทางชีวิต", "Show on timeline"))}
<div id="photo"><img hidden>${x.photo ? check("remove", t("นำรูปออก", "Remove photo")) : ""}<label>${t("แนบรูป", "Photo")} ≤ 5 MB<input type="file" accept="image/png,image/jpeg,image/webp"></label></div>
<footer>${x.id ? btn("delete:" + x.id, t("ลบ", "Delete"), "trash-2") : ""}<button class="gold">${t("บันทึก", "Save")}</button></footer></form>`,
  );
  const f = $("#edit");
  const workFields = () => {
    const section = $("#work-fields");
    if (!section) return;
    const internship = f.kind.value === "internship";
    const enabled = internship || f.elements.work?.checked;
    section.disabled = !enabled;
    section.hidden = !enabled;
    if (!enabled) return;
    const selected = [...section.querySelectorAll("input:checked")].map((box) =>
      Number(box.value),
    );
    section
      .querySelector("input")
      .setCustomValidity(
        selected.length
          ? ""
          : t("เลือกวันทำงานอย่างน้อยหนึ่งวัน", "Choose at least one weekday"),
      );
    if (internship) f.elements.start.max = f.elements.date.value;
    const start = internship ? f.elements.start.value : today;
    const end = f.elements.date.value;
    section.querySelector("small").textContent =
      start && end && start <= end
        ? count(
            internship ? shift(start, -1) : start,
            end,
            true,
            holidays(start, end).concat(internship ? internshipBreak : []),
            selected,
          ) + t(" วันทำงาน · หักวันหยุดแล้ว", " workdays · holidays excluded")
        : "";
  };
  const special = () => {
    const internship = f.kind.value === "internship";
    $("#lead-picker").hidden = f.kind.value !== "event";
    f.elements.lead.disabled = f.kind.value !== "event";
    f.elements.time.required =
      !f.elements.lead.disabled && !!f.elements.lead.value;
    $("#date-label").textContent = internship
      ? t("วันสิ้นสุด", "End date")
      : t("วันที่", "Date");
    const selected = x.days || (internship ? sixDays : weekdays);
    const fields = `<fieldset id="work-fields"><legend>${t("เลือกวันทำงาน", "Workdays")}</legend><div class="week-picks">${[...sixDays, 0].map((d) => `<label><input type="checkbox" value="${d}" ${selected.includes(d) ? "checked" : ""}><span>${fmt(shift("2024-01-07", d), { weekday: "short" })}</span></label>`).join("")}</div><small></small></fieldset>`;
    if (internship) {
      $("#special").innerHTML =
        `<label>${t("วันเริ่มฝึกงาน", "Start date")}<input type="date" name="start" min="1000-01-01" required value="${x.start || x.date}"></label>` +
        fields;
    } else
      $("#special").innerHTML =
        f.kind.value === "countdown"
          ? check(
              "work",
              t("เฉพาะวันทำงาน (ไม่รวมวันนี้)", "Workdays only (excluding today)"),
            ) + fields
          : f.kind.value === "goal"
            ? (originalOwner ? "" : goalFields(x)) +
              check("done", t("สำเร็จแล้ว", "Completed"))
            : "";
    if (f.elements.targetAmount) {
      $("#date-label").textContent = t("วันสิ้นสุด", "End date");
      const { amount, targetAmount, done, start } = f.elements;
      const validate = () => {
        start.max = f.elements.date.value;
        amount.max = targetAmount.value;
      };
      validate();
      f.elements.date.oninput = validate;
      amount.oninput = targetAmount.oninput = () => {
        validate();
        done.checked = Number(amount.value) === Number(targetAmount.value);
      };
      done.onchange = () => {
        if (
          !done.checked &&
          Number(amount.value) === Number(targetAmount.value)
        )
          amount.value = 0;
      };
    } else f.elements.date.oninput = null;
    workFields();
  };
  f.oninput = (e) => {
    if (e.target !== f.kind) workFields();
  };
  special();
  f.kind.onchange = special;
  f.elements.lead.onchange = () => {
    f.elements.time.required = !!f.elements.lead.value;
    if (f.elements.time.required && !f.elements.time.value)
      f.elements.time.focus();
  };
  const img = f.querySelector("img");
  if (x.photo)
    getImage(x)
      .then((src) => {
        img.src = src;
        img.hidden = false;
      })
      .catch(fail);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const submit = f.querySelector(".gold");
    submit.disabled = true;
    try {
      const data = Object.fromEntries(new FormData(f));
      if (data.targetAmount) {
        data.target = Number(data.targetAmount);
        data.amount = Number(data.amount);
        delete data.targetAmount;
      }
      if (data.lead) data.remind = "on";
      if (data.kind === "internship" || data.work) {
        data.days = [...f.querySelectorAll("#work-fields input:checked")].map(
          (box) => Number(box.value),
        );
        if (!data.days.length) throw Error();
      }
      if (!data.title.trim()) throw Error();
      const file = f.querySelector("[type=file]").files[0];
      if (file) {
        if (
          file.size > 5242880 ||
          !["image/png", "image/jpeg", "image/webp"].includes(file.type)
        )
          throw Error();
        data.image = await encode(file);
        data.photo = uuid();
      } else if (x.photo && !data.remove) {
        data.photo = x.photo;
        data.image = x.image;
      }
      date = data.date;
      const saved = { ...data, id: x.id || uuid() };
      await save([saved], base);
      if (
        data.lead &&
        (!x.id ||
          x.lead !== data.lead ||
          x.date !== data.date ||
          x.time !== data.time)
      ) {
        popup(
          t("ตั้งเตือนก่อนนัดแล้ว", "Reminder saved"),
          "<p>" +
            t(
              "เปิดเว็บไว้เพื่อรับการเตือนในแอป หากต้องการเตือนตอนปิดเว็บ ให้เปิดไฟล์นี้ในปฏิทินมือถือและตรวจการเตือนอีกครั้ง ไฟล์จะไม่อัปเดตเมื่อแก้ไขนัด",
              "For reminders with the app closed, import and verify the alarm in your calendar. Changes do not sync to imported files.",
            ) +
            "</p>" +
            btn(
              "ics:" + saved.id,
              t("เพิ่มลงปฏิทินมือถือ", "Add to calendar"),
              "calendar-plus",
              "gold",
            ) +
            btn("close", t("เสร็จ", "Done")),
        );
      }
    } catch (err) {
      fail(err);
    } finally {
      submit.disabled = false;
    }
  };
}
async function backup() {
  const entries = [];
  for (const x of items) {
    if (x.deleted) continue;
    if (x.conflict) throw Error();
    const { dirty, rev, token, photo, ...data } = x;
    if (photo) data.image = await getImage(x);
    entries.push(data);
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify({ version: 1, entries })], {
      type: "application/json",
    }),
  );
  link.download = "life-" + today + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
async function restore(file) {
  const { version, entries } = JSON.parse(await file.text());
  if (version !== 1 || !Array.isArray(entries)) throw Error();
  const changes = [],
    seen = new Set();
  for (const x of entries) {
    if (seen.has(x.id)) throw Error();
    seen.add(x.id);
    if (x.id === "prefs") {
      changes.push({
        id: "prefs",
        goalHeading: String(x.goalHeading || "").slice(0, 60),
        displayName: String(x.displayName || "")
          .trim()
          .slice(0, 50),
        avatar: validAvatar(x.avatar) ? x.avatar : "",
        thai: x.thai === "off" ? "off" : "on",
        islam: x.islam === "off" ? "off" : "on",
        excludeThai: x.excludeThai === "yes" ? "yes" : "no",
        theme: String(x.theme || "night"),
        era: x.era === "ce" ? "ce" : "be",
        lang: x.lang === "en" ? "en" : "th",
      });
      continue;
    }
    if (!/^\d{4}-\d\d-\d\d$/.test(x.date) || shift(x.date, 0) !== x.date)
      throw Error();
    if (
      x.id === "m-" + x.date &&
      Number.isInteger(x.index) &&
      moods()[x.index]
    ) {
      changes.push({ id: x.id, date: x.date, kind: "mood", index: x.index });
      continue;
    }
    if (
      !/^[a-f0-9-]{36}$/.test(x.id) ||
      !Object.hasOwn(types(), x.kind) ||
      !colors.includes(x.color) ||
      typeof x.title !== "string"
    )
      throw Error();
    const { id, date, kind, title, color } = x;
    const data = {
      id,
      date,
      kind,
      title,
      color,
      time: String(x.time || ""),
      note: String(x.note || ""),
      category: String(x.category || ""),
      work: !!x.work,
      done: !!x.done,
      star: !!x.star,
      remind: !!x.remind,
      lead: kind === "event" && leads.includes(x.lead) ? x.lead : "",
    };
    if (kind === "goal" && x.target !== undefined) {
      if (
        !Number.isSafeInteger(x.target) ||
        x.target < 1 ||
        !Number.isSafeInteger(x.amount) ||
        x.amount < 0 ||
        x.amount > x.target ||
        !/^\d{4}-\d\d-\d\d$/.test(x.start) ||
        shift(x.start, 0) !== x.start ||
        x.start > date
      )
        throw Error();
      Object.assign(data, {
        target: x.target,
        amount: x.amount,
        unit: String(x.unit || "").slice(0, 24),
        start: x.start,
      });
    }
    if (kind === "internship" || x.days) {
      if (
        !Array.isArray(x.days) ||
        !x.days.length ||
        x.days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)
      )
        throw Error();
      data.days = [...new Set(x.days)];
      if (kind === "internship") {
        if (
          !/^\d{4}-\d\d-\d\d$/.test(x.start) ||
          shift(x.start, 0) !== x.start ||
          x.start > date
        )
          throw Error();
        data.start = x.start;
      }
    }
    if (x.image) {
      if (
        !/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(x.image) ||
        x.image.length > 6990540
      )
        throw Error();
      data.image = x.image;
      data.photo = uuid();
    }
    changes.push(data);
  }
  if (
    confirm(
      t("นำเข้าและเขียนทับรหัสที่ตรงกันทั้งหมด?", "Import and overwrite matching IDs?") +
        " (" +
        changes.length +
        ")",
    )
  )
    await save(changes);
}
function sharedLine(s) {
  return `<p class="shared-line"><small>${t("แชร์โดย", "From")} ${esc(s.sender)}</small><br>${esc(s.event_date)} ${esc(s.event_time)} · <b>${esc(s.title)}</b></p>`;
}
async function sharing() {
  const events = rows().filter(
    (x) => x.kind === "event" && x.rev && !x.dirty && !x.conflict,
  );
  popup(
    t("แชร์กิจกรรม", "Share events"),
    `<div id="shares">${t("กำลังโหลด", "Loading")}</div>`,
  );
  const container = $("#shares");
  const [outgoing, incoming] = await Promise.all([
    cloud
      .from("event_shares")
      .select("event_id,recipient")
      .eq("owner", account),
    cloud.rpc("shared_events"),
  ]);
  if (outgoing.error || incoming.error) {
    container.textContent = t(
      "โหลดไม่ได้ ตรวจสอบอินเทอร์เน็ตและการตั้งค่าระบบแชร์",
      "Check connection and sharing configuration",
    );
    return;
  }
  shared = incoming.data;
  const remove = t("ยกเลิกการแชร์", "Revoke");
  container.innerHTML = `<label>${t("รหัสของฉัน · ส่งให้คนที่จะแชร์ให้คุณ", "My ID · send to the person sharing with you")}<input readonly value="${esc(account)}"></label>
  <button type="button" id="copy-id" class="outline">${t("คัดลอกรหัส", "Copy ID")}</button>
  <p>${t("ผู้รับดูได้เฉพาะชื่อ วันที่ เวลา และการแก้ไขในอนาคตของกิจกรรมนี้", "Recipients can only view the title, date, time and future changes to these fields.")}</p>
  ${
    events.length
      ? `<form><label>${t("กิจกรรมที่ซิงก์แล้ว", "Synced event")}<select name="event">${events.map((x, i) => `<option value="${i}">${esc(x.date)} ${esc(x.time)} · ${esc(x.title)}</option>`).join("")}</select></label>
  <label>${t("รหัสผู้รับ", "Recipient ID")}<input name="recipient" required maxlength="36" autocomplete="off"></label>
  <button class="gold">${t("แชร์แบบอ่านอย่างเดียว", "Share read-only")}</button></form>`
      : t(
          "เพิ่มและซิงก์รายการประเภทกิจกรรมก่อนแชร์",
          "Add and sync an event to share it.",
        )
  }
  <h3>${t("ฉันแชร์ไว้", "Shared by me")}</h3>
  ${outgoing.data.map((s, i) => `<p class="shared-line">${esc(find(s.event_id)?.title || s.event_id)}<br>${esc(s.recipient)} <button data-revoke="${i}">${remove}</button></p>`).join("") || "—"}
  <h3>${t("แชร์กับฉัน", "Shared with me")}</h3>
  ${shared.map((s, i) => sharedLine(s) + `<button data-leave="${i}">${t("เลิกรับ", "Remove")}</button>`).join("") || "—"}`;
  const received = shared;
  container.querySelector("#copy-id").onclick = () =>
    navigator.clipboard
      .writeText(account)
      .then(() => notice(t("คัดลอกแล้ว", "Copied")))
      .catch(fail);
  async function change(query) {
    const { error } = await query;
    if (error)
      return notice(
        t(
          "แชร์ไม่ได้ ตรวจรหัสผู้รับหรือรายการที่แชร์แล้ว",
          "Check recipient ID and existing shares",
        ),
      );
    if (modal.open && container.isConnected) await sharing();
    render();
  }
  const form = container.querySelector("form");
  if (form)
    form.onsubmit = (e) => {
      e.preventDefault();
      change(
        cloud.from("event_shares").insert({
          owner: account,
          event_id: events[form.elements.event.value].id,
          recipient: form.elements.recipient.value.trim(),
        }),
      ).catch(fail);
    };
  container.onclick = (e) => {
    const { revoke, leave } = e.target.dataset;
    if (revoke === undefined && leave === undefined) return;
    const s = revoke !== undefined ? outgoing.data[revoke] : received[leave];
    change(
      cloud
        .from("event_shares")
        .delete()
        .eq("owner", s.sender || account)
        .eq("recipient", s.recipient || account)
        .eq("event_id", s.event_id),
    ).catch(fail);
  };
}
async function action(value) {
  const [op, id] = value.split(":");
  const x = find(id);
  switch (op) {
    case "goal-prev":
    case "goal-next":
      date = shift(date, 0, op === "goal-prev" ? -1 : 1);
      break;
    case "goal-heading": {
      const base = items,
        current = prefs;
      popup(
        t("ชื่อหัวข้อทุกเดือน", "Heading for all months"),
        `<form id="heading"><input maxlength="60" name="heading" placeholder="${defaultHeading()}" value="${esc(current.goalHeading)}"><small>${t("เว้นว่างเพื่อใช้ชื่อเดิม", "Leave blank for the default")}</small><button class="gold">${t("บันทึก", "Save")}</button></form>`,
      );
      $("#heading").onsubmit = (e) => {
        e.preventDefault();
        save(
          [
            {
              ...current,
              id: "prefs",
              goalHeading: e.target.elements.heading.value.trim(),
            },
          ],
          base,
        ).catch(fail);
      };
      return;
    }
    case "goal-done":
      if (x?.kind === "goal")
        await save([
          {
            ...x,
            done: !x.done,
            ...(x.done && x.amount === x.target && x.target
              ? { amount: 0 }
              : {}),
          },
        ]);
      return;
    case "profile":
      return editProfile();
    case "sharing":
      return sharing();
    case "quick":
      return popup(
        t("เพิ่มรายการ", "Quick add"),
        '<div class="quick">' +
          Object.entries(types())
            .map(([kind, label]) =>
              btn(
                "new:" + kind,
                label,
                kind === "journal"
                  ? "book-open"
                  : kind === "goal"
                    ? "target"
                    : "calendar-plus",
                "outline",
              ),
            )
            .join("") +
          "</div>",
      );
    case "ics":
      return downloadAlarm(x);
    case "flip":
      return flip(today);
    case "menu":
      $("nav").classList.toggle("open");
      return;
    case "new":
      modal.close();
      if (id === "goal" && !originalOwner) {
        const first = date.slice(0, 8) + "01";
        return editor({ kind: id, start: first, date: shift(first, -1, 1) });
      }
      return editor({ date, kind: id });
    case "locate":
      return locate(t, render, notice);
    case "phone":
      return togglePhone(cloud, t, notice);
    case "edit":
      if (!x && /^(thai|islam)/.test(id)) {
        const special = extras(id.slice(-10)).find((item) => item.id === id);
        return popup(
          esc(special.title),
          "<p>" +
            fmt(special.date) +
            "</p><p>" +
            (special.group === "thai"
              ? t(
                  originalOwner
                    ? "วันสำคัญไทย • ตรวจสอบวันหยุดกับสถานที่ฝึกงาน"
                    : "วันสำคัญไทย",
                  "Check your workplace holiday schedule",
                )
              : t(
                  "วันที่โดยประมาณ โปรดตรวจประกาศจุฬาราชมนตรี",
                  "Estimated date, check local moon sighting",
                )) +
            "</p>" +
            btn(
              "holiday:" + id,
              t("เพิ่มเป็นวันหยุดส่วนตัว", "Add personal holiday"),
              "plus",
              "gold",
            ),
        );
      }
      return editor(x);
    case "holiday": {
      const special = extras(id.slice(-10)).find((item) => item.id === id);
      modal.close();
      return editor({
        kind: "holiday",
        title: special.title,
        date: special.date,
      });
    }

    case "delete":
      if (confirm(t("ลบรายการนี้หรือไม่?", "Delete entry?")))
        await save([{ id, deleted: true }], [modal.original || x]);
      return;
    case "close":
      modal.close();
      return;
    case "view":
      view = Number(id);
      break;
    case "today":
      date = today;
      break;
    case "prev":
    case "next": {
      const n = op === "prev" ? -1 : 1;
      date =
        !view || location.hash === "#mood"
          ? shift(date, 0, n)
          : shift(date, n * (view === 1 ? 7 : 1));
      break;
    }
    case "day":
      date = id;
      break;
    case "feel":
      return save([
        {
          id: "m-" + date,
          date,
          kind: "mood",
          index: Number(id),
          deleted: mood(date)?.index === Number(id),
        },
      ]);
    case "export":
      return backup();
    case "sync":
      return refresh();
    case "logout":
      if (
        items.some((x) => x.dirty) &&
        !confirm(t("มีข้อมูลรอซิงก์ ออกจากระบบหรือไม่?", "Pending changes. Sign out?"))
      )
        return;
      await cloud.auth.signOut({ scope: "local" });
      rememberDevice(false);
      sessionStorage.removeItem(
        "verified-" + import.meta.env.VITE_SUPABASE_URL,
      );
      location.reload();
      return;
    case "resolve": {
      const preview = ({ image, conflict, token, dirty, rev, ...rest }) =>
        "<pre>" + esc(JSON.stringify(rest, null, 2)) + "</pre>";
      popup(
        t("เลือกฉบับที่ต้องการเก็บ", "Choose version to keep"),
        preview(x) +
          btn("mine:" + id, t("เครื่องนี้", "Local"), "", "gold") +
          preview(x.conflict) +
          btn("theirs:" + id, t("คลาวด์", "Cloud"), "", "outline"),
      );
      return;
    }
    case "mine":
    case "theirs":
      return save([
        { ...(op === "mine" ? x : x.conflict), resolve: x.conflict.rev },
      ]);
  }
  render();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-do]");
  if (b) action(b.dataset.do).catch(fail);
  if (e.target.closest("a,main") && !e.target.closest(".mobile"))
    $("nav")?.classList.remove("open");
});
window.onhashchange = () => {
  date = today;
  view = 0;
  render();
  window.scrollTo(0, 0);
};
window.onresize = () => {
  if ($("canvas")) landscape($("canvas"));
};
window.ononline = refresh;
window.onoffline = showStatus;
async function start(uid) {
  account = uid;
  if (cloud)
    cloud.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || (session && session.user.id !== uid)) {
        ready = false;
        app.replaceChildren();
        modal.close();
        setTimeout(() => location.reload(), 0);
      }
    });
  items = await openStore(uid);
  ready = true;
  channel = new BroadcastChannel("life-" + uid);
  channel.onmessage = async () => {
    if (!modal.open) {
      items = await all();
      render();
    }
  };
  render();
  refresh();
  const alarms = () => checkAlarms(rows(), t, notice).catch(fail);
  setInterval(() => {
    if (!document.hidden && tickPrayer() && !modal.open) render();
  }, 1000);
  setInterval(alarms, 10000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      alarms();
      refresh();
    }
  });
  alarms();
  setInterval(() => {
    if (document.hidden) return;
    const autoTheme =
      (new Date().getUTCHours() + 7) % 24 >= 6 &&
      (new Date().getUTCHours() + 7) % 24 < 18
        ? "day"
        : "night";
    if (
      (!prefs.theme || prefs.theme === "auto") &&
      document.body.dataset.theme !== autoTheme
    )
      document.body.dataset.theme = autoTheme;
    if (today !== day()) {
      if (date === today) date = day();
      today = day();
      render();
    }
    refresh();
  }, 30000);
}
async function init() {
  document.body.dataset.theme =
    (new Date().getUTCHours() + 7) % 24 >= 6 &&
    (new Date().getUTCHours() + 7) % 24 < 18
      ? "day"
      : "night";
  if (preview) return start("demo");
  if (!cloud) {
    app.textContent = "กรุณาตั้งค่า Supabase · Configuration required";
    return;
  }
  const {
    data: { session },
    error: sessionError,
  } = await cloud.auth.getSession();
  function retrySession() {
    app.innerHTML =
      '<section class="login"><p>ยังเปิดปฏิทินไม่ได้ โปรดตรวจการเชื่อมต่อแล้วลองอีกครั้ง</p><button id="retry-session" class="gold">ลองอีกครั้ง · Retry</button><button id="change-account">เปลี่ยนบัญชี · Switch account</button></section>';
    $("#retry-session").onclick = () => location.reload();
    $("#change-account").onclick = async () => {
      await cloud.auth.signOut({ scope: "local" });
      location.reload();
    };
    window.addEventListener("online", () => location.reload(), { once: true });
  }
  if (sessionError && (!sessionError.status || sessionError.status >= 500))
    return retrySession();
  const verified = "verified-" + import.meta.env.VITE_SUPABASE_URL;
  if (
    !navigator.onLine &&
    session &&
    sessionStorage.getItem(verified) === session.user.id &&
    session.expires_at > Date.now() / 1000
  ) {
    originalOwner =
      sessionStorage.getItem(verified + "-owner") === session.user.id;
    return start(session.user.id);
  }
  async function authorize() {
    const { data, error } = await cloud.auth.getUser();
    if (error || !data.user) throw Error();
    const role = await cloud.rpc("is_calendar_owner");
    if (role.error || typeof role.data !== "boolean") throw Error();
    originalOwner = role.data;
    sessionStorage.setItem(
      verified + "-owner",
      originalOwner ? data.user.id : "",
    );
    choosePersistence();
    sessionStorage.setItem(verified, data.user.id);
    await start(data.user.id);
  }
  if (session) {
    try {
      await authorize();
      return;
    } catch {
      if ((await cloud.auth.getSession()).data.session) return retrySession();
    }
  }
  app.innerHTML = `<section class="login"><h2><img class="wordmark" src="./calendar-heart.svg" alt="Calendar with U"></h2><form><input type="email" autocomplete="username" name="email" required placeholder="Email"><input type="password" autocomplete="current-password" name="password" required placeholder="Password"><label><input type="checkbox" id="remember" checked> จำฉันบนเครื่องส่วนตัว · Stay signed in</label><button class="gold">เข้าสู่ระบบ · Sign in</button><small></small></form></section>`;
  icons();
  const register = document.createElement("button");
  register.type = "button";
  register.className = "outline";
  const login = $("form");
  login.append(register);
  let signup = false;
  function mode(create) {
    signup = create;
    login.querySelector("button").textContent = create
      ? "สมัครสมาชิก · Sign up"
      : "เข้าสู่ระบบ · Sign in";
    register.textContent = create
      ? "กลับไปเข้าสู่ระบบ · Sign in"
      : "สร้างบัญชีใหม่ · Create account";
    login.elements.password.autocomplete = create
      ? "new-password"
      : "current-password";
    login.elements.password.minLength = create ? 8 : 1;
    login.querySelector("small").textContent = create
      ? "รหัสผ่านอย่างน้อย 8 ตัว · Minimum 8 characters"
      : "";
  }
  mode(false);
  register.onclick = () => mode(!signup);
  login.onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    f.querySelector("button").disabled = true;
    try {
      rememberDevice($("#remember").checked);
      register.disabled = true;
      const credentials = Object.fromEntries(new FormData(f));
      const { data, error } = signup
        ? await cloud.auth.signUp({
            ...credentials,
            options: { emailRedirectTo: location.origin + location.pathname },
          })
        : await cloud.auth.signInWithPassword(credentials);
      f.elements.password.value = "";
      if (error) throw error;
      if (signup && !data.session) {
        mode(false);
        f.querySelector("small").textContent =
          "ตรวจอีเมลเพื่อยืนยันบัญชีก่อนเข้าสู่ระบบ · Check your email to confirm";
        return;
      }
      try {
        await authorize();
      } catch {
        return retrySession();
      }
    } catch {
      f.querySelector("small").textContent = signup
        ? "สมัครไม่ได้ ตรวจอีเมลและรหัสผ่าน · Sign up failed"
        : "เข้าสู่ระบบไม่ได้ · Access denied";
    } finally {
      register.disabled = false;
      f.querySelector("button").disabled = false;
    }
  };
}
init().catch(fail);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" });
