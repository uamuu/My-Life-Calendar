const risk = ["ดีมาก", "ดี", "ปานกลาง", "เริ่มกระทบสุขภาพ", "กระทบสุขภาพ"];
export function airIndex(n) {
  return [15, 25, 37.5, 75].filter((x) => n > x).length;
}
const cache = new Map();
const load = async (url) => {
  if (Date.now() - (cache.get(url)?.time || 0) > 1800000) {
    const promise = fetch(url, { signal: AbortSignal.timeout(12000) })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .catch(() => {
        cache.delete(url);
        return null;
      });
    cache.set(url, { promise, time: Date.now() });
  }
  return cache.get(url).promise;
};
export function weatherLabel(code, t) {
  if (code == null) return "";
  if (code === 0) return t("ฟ้าใส", "Clear");
  if (code <= 3) return t("มีเมฆ", "Cloudy");
  if (code <= 48) return t("หมอก", "Fog");
  if (code >= 95) return t("ฝนฟ้าคะนอง", "Storms");
  if (code >= 71 && code <= 77) return t("หิมะ", "Snow");
  return t("ฝน", "Rain");
}
export async function forecast(el, date, t) {
  const point = JSON.parse(localStorage.getItem("life-weather") || "null");
  const [lat, lon] = point || [13.76, 100.5];
  const params =
    "latitude=" +
    Number(lat) +
    "&longitude=" +
    Number(lon) +
    "&timezone=Asia%2FBangkok&past_days=2";
  const place = point
    ? t("ตำแหน่งของฉัน", "My location")
    : t("กรุงเทพฯ", "Bangkok");
  el.innerHTML = '<button data-do="locate">⌖ ' + place + "</button> …";
  const [w, a] = await Promise.all([
    load(
      "https://api.open-meteo.com/v1/forecast?" +
        params +
        "&forecast_days=7&daily=temperature_2m_max,temperature_2m_min,weather_code",
    ),
    load(
      "https://air-quality-api.open-meteo.com/v1/air-quality?" +
        params +
        "&forecast_days=5&hourly=pm2_5",
    ),
  ]);
  if (!el.isConnected) return;
  const i = w?.daily?.time.indexOf(date) ?? -1;
  const temp =
    i >= 0 &&
    Number.isFinite(w.daily.temperature_2m_min[i]) &&
    Number.isFinite(w.daily.temperature_2m_max[i])
      ? weatherLabel(w.daily.weather_code[i], t) +
        " " +
        Math.round(w.daily.temperature_2m_min[i]) +
        "–" +
        Math.round(w.daily.temperature_2m_max[i]) +
        "°C"
      : t("ไม่มีพยากรณ์", "No forecast");
  const values =
    a?.hourly?.pm2_5.filter(
      (v, j) => a.hourly.time[j].startsWith(date) && Number.isFinite(v),
    ) || [];
  let dust = "PM2.5 · —";
  if (values.length === 24) {
    const n = (values.reduce((s, v) => s + v, 0) / 24).toFixed(1),
      level = airIndex(n);
    dust =
      '<i class="risk-dot" style="background:' +
      ["#2790ed", "#16a56c", "#edb509", "#ed772d", "#ef4456"][level] +
      '"></i> PM2.5 ' +
      n +
      " µg/m³ · " +
      t(risk, [
        "Very good",
        "Good",
        "Moderate",
        "Initial health impact",
        "Health impact",
      ])[level];
  }
  el.innerHTML =
    '<button data-do="locate">⌖ ' +
    place +
    " ▾</button><b>" +
    temp +
    "</b><b>" +
    dust +
    "</b><small>" +
    t("ประมาณการเฉลี่ย 24 ชม.", "Estimated daily mean") +
    ' · <a href="https://open-meteo.com/" target="_blank" rel="noopener">CAMS / Open-Meteo</a></small>';
}
export function locate(t, render, notice) {
  if (
    localStorage.getItem("life-weather") &&
    confirm(
      t(
        "กลับไปใช้กรุงเทพฯ หรือกดยกเลิกเพื่อหาตำแหน่งใหม่",
        "Reset to Bangkok? Cancel to refresh location.",
      ),
    )
  ) {
    localStorage.removeItem("life-weather");
    render();
    return;
  }
  if (
    !confirm(
      t(
        "ส่งพิกัดโดยประมาณให้ Open-Meteo เพื่อดูอากาศและฝุ่น และจำตำแหน่งบนเครื่องนี้?",
        "Share approximate coordinates with Open-Meteo and remember them on this device?",
      ),
    )
  )
    return;
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      localStorage.setItem(
        "life-weather",
        JSON.stringify([
          coords.latitude.toFixed(2),
          coords.longitude.toFixed(2),
        ]),
      );
      render();
    },
    () => notice(t("หาตำแหน่งไม่ได้ ตรวจสิทธิ์ตำแหน่ง", "Check location permissions")),
    { timeout: 12000 },
  );
}
