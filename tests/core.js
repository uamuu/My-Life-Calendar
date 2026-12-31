import test from "node:test";
import { noteFor } from "../src/messages.js";
import { alarmAt, calendarFile, due } from "../src/alarms.js";
import { prayerSchedule, nextPrayer } from "../src/prayer.js";
test("366 unique daily messages in each language", () => {
  const notes = Array.from({ length: 366 }, (_, i) =>
    noteFor(shift("2028-01-01", i)),
  );
  for (const index of [0, 2])
    assert.equal(new Set(notes.map((n) => n[index])).size, 366);
});
test("Five Bangkok prayers, next morning and location change", () => {
  const date = "2026-12-31",
    times = prayerSchedule(date);
  assert.equal(times.length, 5);
  assert.ok(
    times.every(
      ({ at }, i) =>
        Number.isFinite(at) &&
        day(new Date(at)) === date &&
        (!i || at > times[i - 1].at),
    ),
  );
  assert.equal(
    nextPrayer(date, undefined, "Singapore", times[4].at).at,
    prayerSchedule("2027-01-01")[0].at,
  );
  assert.notEqual(prayerSchedule(date, [7.89, 98.4])[0].at, times[0].at);
});
test("Timed alerts use Bangkok time and preserve calendar alarms", () => {
  for (const lead of ["5", "30", "60", "1440"]) {
    const x = {
      date: "2027-01-01",
      time: "00:04",
      id: "test",
      title: "ลอง,พรุ่งนี้",
      lead,
    };
    const at = alarmAt(x);
    assert.equal(at, Date.parse("2026-12-31T17:04Z") - Number(lead) * 60000);
    assert.ok(
      due(x, at) && !due(x, at - 1) && !due({ ...x, deleted: true }, at),
    );
    assert.ok(calendarFile(x).includes("TRIGGER:-PT" + lead + "M"));
  }
});
test("New Year closure applies only to internship shifts once", () => {
  const plan = {
    kind: "internship",
    start: "2026-12-28",
    date: "2027-01-04",
    days: sixDays,
  };
  const overlapping = ["2026-12-31", "2027-01-01", "2027-01-02"];
  for (const off of [[], overlapping]) {
    assert.deepEqual(progress(plan, "2026-12-30", off), { total: 4, left: 1 });
    for (const date of ["2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"])
      assert.equal(onDuty(plan, date, off), false);
    assert.equal(onDuty(plan, "2027-01-04", off), true);
  }
  assert.equal(count("2026-12-30", "2027-01-03", true, [], sixDays), 3);
});
import { createHash } from "node:crypto";
import { airIndex } from "../src/weather.js";
import { holidaysForYear } from "../src/dates.js";
test("Thai dates, estimated Islamic events and daily PM bands", () => {
  const dates = holidaysForYear("2027");
  assert.ok(dates.some((x) => x.date === "2027-02-22" && x.group === "thai"));
  assert.ok(dates.filter((x) => x.group === "islam").length >= 9);
  assert.deepEqual(
    [15, 15.1, 25, 25.1, 37.5, 37.6, 75, 75.1].map(airIndex),
    [0, 1, 1, 2, 2, 3, 3, 4],
  );
});
import assert from "node:assert/strict";
import {
  count,
  day,
  shift,
  merge,
  progress,
  sixDays,
  onDuty,
} from "../src/core.js";
test("internship range, Saturday, holidays and custom weeks", () => {
  const x = {
    kind: "internship",
    start: "2027-01-04",
    date: "2027-01-16",
    days: sixDays,
  };
  const off = ["2027-01-09", "2027-01-09", "2027-01-10"];
  assert.deepEqual(progress(x, "2027-01-01", off), { total: 11, left: 11 });
  assert.deepEqual(progress(x, "2027-01-04", off), { total: 11, left: 10 });
  assert.deepEqual(progress(x, "2027-01-16", off), { total: 11, left: 0 });
  assert.equal(onDuty(x, "2027-01-16", off), true);
  assert.equal(onDuty(x, "2027-01-09", off), false);
  assert.equal(onDuty(x, "2027-01-17", off), false);
  assert.equal(count("2027-01-03", "2027-01-17", true, off, [0, 2, 6]), 4);
  assert.equal(count("2027-01-03", "2027-01-17", true, off), 10);
});
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
test("Bangkok midnight and leap year", () => {
  assert.equal(day(new Date("2026-12-31T17:00Z")), "2027-01-01");
  assert.equal(shift("2024-01-31", 0, 1), "2024-02-29");
});
test("days, weekends and duplicate holidays", () => {
  const a = "2026-12-25",
    b = "2027-01-04";
  assert.equal(count(a, b), 10);
  assert.equal(
    count(a, b, true, ["2027-01-01", "2027-01-01", "2027-01-02"]),
    5,
  );
  assert.equal(count(b, b, true), 0);
});
test("sync replay, tombstone and conflict", () => {
  const a = { id: "e", rev: 1, dirty: true, token: "a" };
  const remote = [{ id: "e", rev: 2, body: { deleted: true, token: "b" } }];
  assert.ok(merge([a], remote)[0].conflict.deleted);
  assert.equal(merge([{ ...a, token: "b" }], remote)[0].dirty, false);
  assert.equal(merge([{ ...a, dirty: false }], remote)[0].deleted, true);
});
test("Postgres owner, outsider and anonymous RLS on entries and private images", async () => {
  const db = new PGlite();
  try {
    const uid = "11111111-1111-4111-8111-111111111111",
      other = uid.replaceAll("1", "2");
    await db.exec(`create role authenticated;create role anon;
create schema auth;create schema storage;
create table auth.users(id uuid primary key);insert into auth.users values('${uid}'),('${other}');
create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;
create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
grant usage on schema auth,storage to authenticated,anon;
grant select,insert on storage.objects to authenticated,anon;`);
    await db.exec(
      readFileSync("supabase/schema.sql", "utf8").replaceAll("OWNER_UUID", uid),
    );
    await db.exec(`set role authenticated;set app.uid='${uid}';
insert into entries values('${uid}','event',1,'{}');
insert into storage.objects values('memories','${uid}/photo');
update entries set rev=2 where rev=1;`);
    assert.equal(
      (await db.query("select rev::int from entries")).rows[0].rev,
      2,
    );
    await db.exec(`set app.uid='${other}'`);
    for (const table of ["entries", "storage.objects"])
      assert.equal((await db.query("select * from " + table)).rows.length, 0);
    assert.equal(
      (await db.query("update entries set rev=3 returning id")).rows.length,
      0,
    );
    await assert.rejects(
      db.exec(`insert into entries values('${other}','x',1,'{}')`),
      /row-level/,
    );
    await assert.rejects(
      db.exec(`insert into storage.objects values('memories','${other}/x')`),
      /row-level/,
    );
    await db.exec("reset role");
    await db.exec(
      readFileSync("supabase/push.sql", "utf8")
        .replaceAll("OWNER_UUID", uid)
        .replaceAll(
          "DIGEST_HASH",
          createHash("sha256").update("sample").digest("hex"),
        ),
    );
    await db.exec("set role authenticated");
    await assert.rejects(
      db.exec(`insert into calendar_devices values('${other}','{}')`),
      /row-level/,
    );
    await db.exec("set role anon");
    await assert.rejects(
      db.query("select public.calendar_digest('incorrect')"),
    );
    assert.equal(
      (await db.query("select public.calendar_digest('sample') as digest"))
        .rows[0].digest.count,
      0,
    );
    await assert.rejects(
      db.query("select * from entries"),
      /permission denied/,
    );
    assert.equal(
      (await db.query("select * from storage.objects")).rows.length,
      0,
    );
    await db.exec("reset role");
    await db.exec(
      readFileSync("supabase/members.sql", "utf8").replaceAll(
        "OWNER_UUID",
        uid,
      ),
    );
    await db.exec(`set role authenticated; set app.uid='${uid}';
      update entries set body='{"kind":"event","title":"Trip","date":"2027-01-01","time":"12:30","note":"secret","photo":"private"}';
      insert into entries values('${uid}','prefs',1,'{"lang":"th"}');
      insert into event_shares values('${uid}','event','${other}')`);
    await assert.rejects(
      db.exec(`insert into event_shares values('${uid}','prefs','${other}')`),
      /row-level/,
    );
    await db.exec(`set app.uid='${other}';
      insert into entries values('${other}','prefs',1,'{"lang":"en"}'),('${other}','event',1,'{}');
      insert into storage.objects values('memories','${other}/photo')`);
    assert.deepEqual((await db.query("select * from shared_events()")).rows, [
      {
        sender: uid,
        event_id: "event",
        title: "Trip",
        event_date: "2027-01-01",
        event_time: "12:30",
      },
    ]);
    assert.equal(
      (await db.query(`select * from entries where owner='${uid}'`)).rows
        .length,
      0,
    );
    assert.equal(
      (await db.query("select * from storage.objects")).rows.length,
      1,
    );
    await assert.rejects(
      db.exec(`insert into storage.objects values('memories','${uid}/x')`),
      /row-level/,
    );
    await db.exec(
      `set app.uid='${uid}'; delete from event_shares; set app.uid='${other}'`,
    );
    assert.equal(
      (await db.query("select * from shared_events()")).rows.length,
      0,
    );
    await db.exec(`set app.uid='${uid}'; insert into event_shares values('${uid}','event','${other}');
      update entries set body='{"kind":"journal"}' where id='event'`);
    assert.equal((await db.query("select * from event_shares")).rows.length, 0);
    await db.exec("set role anon");
    await assert.rejects(
      db.query("select * from shared_events()"),
      /permission denied/,
    );
  } finally {
    await db.close();
  }
});
import { reminders } from "../src/core.js";
test("reminders include today through day seven across years", () => {
  const today = "2026-12-30";
  const rows = [
    { date: shift(today, 7), kind: "holiday" },
    { date: shift(today, 8), kind: "memory" },
    { date: shift(today, -1), kind: "countdown" },
    { date: today, kind: "goal", done: true },
    { date: today, kind: "event", remind: true },
    { date: today, kind: "event" },
    { date: today, kind: "memory", deleted: true },
    { date: shift(today, 1), kind: "countdown", star: true },
  ];
  assert.deepEqual(reminders(rows, today), [rows[4], rows[7], rows[0]]);
});
