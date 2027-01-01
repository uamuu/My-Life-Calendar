import { createClient } from "@supabase/supabase-js";
import { merge } from "./core";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_KEY;
if (key && !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))
  throw Error("Use a publishable key");
const rememberKey = "calendar-remember-" + url;
export function rememberDevice(remember) {
  localStorage.setItem(rememberKey, remember ? "yes" : "no");
}
export function choosePersistence() {
  if (localStorage.getItem(rememberKey) !== null) return;
  const key = cloud.auth.storageKey;
  const saved = sessionStorage.getItem(key);
  if (!saved) return;
  const remember = confirm(
    "จำบัญชีนี้บนเครื่องส่วนตัวเพื่อเข้าใช้ครั้งถัดไปไหม? กดยกเลิกหากใช้เครื่องร่วมกับผู้อื่น\nStay signed in on this private device?",
  );
  rememberDevice(remember);
  if (remember) authStorage.setItem(key, saved);
}
function authStore() {
  return localStorage.getItem(rememberKey) === "yes"
    ? localStorage
    : sessionStorage;
}
const authStorage = {
  getItem: (key) => authStore().getItem(key),
  setItem(key, value) {
    authStore().setItem(key, value);
    (authStore() === localStorage ? sessionStorage : localStorage).removeItem(
      key,
    );
  },
  removeItem(key) {
    sessionStorage.removeItem(key);
    localStorage.removeItem(key);
  },
};
export const cloud =
  url && key
    ? createClient(url, key, {
        auth: {
          storage: authStorage,
          detectSessionInUrl: true,
          persistSession: true,
          autoRefreshToken: true,
        },
      })
    : null;
export const preview =
  !cloud && (import.meta.env.DEV || location.hostname === "127.0.0.1");
let db, owner;
function request(req) {
  return new Promise((ok, no) => {
    req.onsuccess = () => ok(req.result);
    req.onerror = () => no(req.error);
  });
}
export async function openStore(uid) {
  owner = uid;
  const req = indexedDB.open("life-" + (url || "local") + "-" + uid, 1);
  req.onupgradeneeded = () =>
    req.result.createObjectStore("items", { keyPath: "id" });
  db = await request(req);
  return all();
}
export function all() {
  return request(db.transaction("items").objectStore("items").getAll());
}
export function write(items) {
  return new Promise((ok, no) => {
    const tx = db.transaction("items", "readwrite");
    tx.oncomplete = ok;
    tx.onabort = () => no(tx.error);
    for (const item of items) tx.objectStore("items").put(item);
  });
}
function check({ data, error }) {
  if (error) throw error;
  return data;
}
const bucket = () => cloud.storage.from("memories");
export async function sync() {
  const local = await all(),
    remote = [];
  for (let offset = 0; ; offset += 200) {
    const page = check(
      await cloud
        .from("entries")
        .select("id,rev,body")
        .eq("owner", owner)
        .order("id")
        .range(offset, offset + 199),
    );
    remote.push(...page);
    if (page.length < 200) break;
  }
  const rows = merge(local, remote);
  for (const row of rows) {
    if (!row.dirty || row.conflict) continue;
    const { id, dirty, rev, image, ...body } = row;
    if (image && body.photo) {
      const blob = await (await fetch(image)).blob();
      const result = await bucket().upload(owner + "/" + body.photo, blob);
      if (
        result.error &&
        String(result.error.statusCode) !== "409" &&
        result.error.error !== "Duplicate"
      )
        throw result.error;
    }
    const table = cloud.from("entries");
    const res = await (
      rev
        ? table
            .update({ rev: rev + 1, body })
            .eq("owner", owner)
            .eq("id", id)
            .eq("rev", rev)
        : table.insert({ id, owner, rev: 1, body })
    ).select("rev");
    if (res.error?.code === "23505") continue;
    if (check(res).length) {
      row.rev = rev + 1;
      row.dirty = false;
    }
  }
  await write(rows);
  return rows;
}
export async function getImage(row) {
  if (row.image) return row.image;
  if (!row.photo) return "";
  return encode(check(await bucket().download(owner + "/" + row.photo)));
}
export function encode(blob) {
  return new Promise((ok, no) => {
    const reader = new FileReader();
    reader.onload = () => ok(reader.result);
    reader.onerror = no;
    reader.readAsDataURL(blob);
  });
}
