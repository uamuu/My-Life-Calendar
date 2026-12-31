const fixed = {
  "01-01": ["วันขึ้นปีใหม่", "New Year"],
  "04-06": ["วันจักรี", "Chakri Day"],
  "04-13": ["สงกรานต์", "Songkran"],
  "04-14": ["สงกรานต์", "Songkran"],
  "04-15": ["สงกรานต์", "Songkran"],
  "05-01": ["วันแรงงาน", "Labour Day"],
  "05-04": ["วันฉัตรมงคล", "Coronation Day"],
  "06-03": ["วันเฉลิมพระชนมพรรษาพระราชินี", "Queen’s Birthday"],
  "07-28": ["วันเฉลิมพระชนมพรรษาพระมหากษัตริย์", "King’s Birthday"],
  "08-12": ["วันแม่แห่งชาติ", "Mother’s Day"],
  "10-13": ["วันนวมินทรมหาราช", "King Bhumibol Memorial Day"],
  "10-23": ["วันปิยมหาราช", "Chulalongkorn Day"],
  "12-05": ["วันพ่อแห่งชาติ", "Father’s Day"],
  "12-10": ["วันรัฐธรรมนูญ", "Constitution Day"],
  "12-31": ["วันสิ้นปี", "New Year’s Eve"],
};
const extra = {
  2026: {
    "01-02": ["วันหยุดพิเศษ", "Special holiday"],
    "03-03": ["มาฆบูชา", "Makha Bucha"],
    "05-31": ["วิสาขบูชา", "Visakha Bucha"],
    "06-01": ["ชดเชยวิสาขบูชา", "Visakha substitute"],
    "07-29": ["อาสาฬหบูชา", "Asalha Bucha"],
    "12-07": ["ชดเชยวันพ่อ", "Father’s Day substitute"],
    "12-16": ["วันหยุดพิเศษ", "Special holiday"],
  },
  2027: {
    "02-21": ["มาฆบูชา", "Makha Bucha"],
    "02-22": ["ชดเชยมาฆบูชา", "Makha substitute"],
    "05-03": ["ชดเชยวันแรงงาน", "Labour substitute"],
    "05-20": ["วิสาขบูชา", "Visakha Bucha"],
    "07-18": ["อาสาฬหบูชา", "Asalha Bucha"],
    "07-19": ["ชดเชยอาสาฬหบูชา", "Asalha substitute"],
    "10-25": ["ชดเชยวันปิยมหาราช", "Chulalongkorn substitute"],
    "12-06": ["ชดเชยวันพ่อ", "Father’s Day substitute"],
  },
};
const lunar = {
  "1-1": ["ปีใหม่ฮิจเราะห์", "Hijri New Year"],
  "1-10": ["อาชูรอ", "Ashura"],
  "3-12": ["เมาลิด", "Mawlid"],
  "7-27": ["อิสรออ์และมิอ์รอจ", "Isra and Mi’raj"],
  "8-15": ["นิศฟูชะอ์บาน", "Mid-Sha’ban"],
  "9-1": ["เริ่มรอมฎอน", "Ramadan begins"],
  "9-21": ["เริ่มสิบคืนสุดท้ายรอมฎอน", "Last ten nights of Ramadan"],
  "10-1": ["อีฎิ้ลฟิตริ", "Eid al-Fitr"],
  "12-9": ["วันอะเราะฟะฮ์", "Arafah"],
  "12-10": ["อีฎิ้ลอัดฮา", "Eid al-Adha"],
};
const hijri = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura", {
  timeZone: "UTC",
  month: "numeric",
  day: "numeric",
});
const cache = new Map();
export function holidaysForYear(year, english = false) {
  const key = year + ":" + english;
  if (cache.has(key)) return cache.get(key);
  const output = [];
  function add(date, group, pair) {
    output.push({
      id: group + date,
      date,
      kind: "holiday",
      group,
      color: group === "thai" ? "#3385ff" : "#27aa88",
      title:
        pair[english ? 1 : 0] +
        (group === "islam" ? (english ? " (estimated)" : " (ประมาณ)") : ""),
    });
  }
  for (const [d, names] of Object.entries({ ...fixed, ...extra[year] }))
    add(year + "-" + d, "thai", names);
  for (
    let d = new Date(year + "-01-01T12:00Z");
    d.getUTCFullYear() === Number(year);
    d.setUTCDate(d.getUTCDate() + 1)
  ) {
    const parts = Object.fromEntries(
      hijri.formatToParts(d).map((p) => [p.type, p.value]),
    );
    const names = lunar[parts.month + "-" + parts.day];
    if (names) add(d.toISOString().slice(0, 10), "islam", names);
  }
  cache.set(key, output);
  return output;
}
export function thaiDays(first, last) {
  const dates = [];
  for (let y = Number(first.slice(0, 4)); y <= Number(last.slice(0, 4)); y++)
    for (const d of Object.keys({ ...fixed, ...extra[y] }))
      dates.push(y + "-" + d);
  return dates;
}
