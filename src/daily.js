const notes = [
  [
    "ไม่ต้องเก่งตั้งแต่วันแรก",
    "เลือกหนึ่งเรื่องที่อยากถามพี่เลี้ยงวันนี้",
    "You can learn as you go.",
    "Ask your mentor one question today.",
  ],
  [
    "ก้าวเล็ก ๆ ก็นับนะ",
    "ลองจดสิ่งที่ทำได้ดีขึ้นกว่าสัปดาห์ก่อนสักข้อ",
    "Small steps count.",
    "Name one thing that feels easier than last week.",
  ],
  [
    "พักสักนิดก็ได้",
    "คลายไหล่ หายใจลึก ๆ แล้วจิบน้ำสักหน่อย",
    "Take a little break.",
    "Drop your shoulders, breathe deeply and sip some water.",
  ],
  [
    "วันนี้เริ่มใหม่ได้เสมอ",
    "เลือกงานชิ้นเล็กที่สุด แล้วเริ่มแค่ห้านาที",
    "A fresh start is always possible.",
    "Pick a small task and give it five minutes.",
  ],
  [
    "คำถามของคุณมีค่า",
    "ลองขอตัวอย่างงานที่ดีสักชิ้นมาเรียนรู้",
    "Your questions matter.",
    "Ask for one example you can learn from.",
  ],
  [
    "ขอบคุณตัวเองที่มาไกลขนาดนี้",
    "ก่อนนอน ลองเขียนเรื่องที่ภูมิใจไว้หนึ่งบรรทัด",
    "Give yourself some credit.",
    "Write one line about something you’re proud of.",
  ],
  [
    "มีพื้นที่ให้ความสุขเล็ก ๆ เสมอ",
    "มองหาสีที่ชอบระหว่างเดินทางวันนี้",
    "Make space for a little joy.",
    "Look for your favourite colour on the way home.",
  ],
  [
    "ผิดได้ เรียนรู้ได้",
    "จดหนึ่งอย่างที่อยากลองทำต่างออกไปครั้งหน้า",
    "Mistakes leave room to grow.",
    "Note one thing to try differently next time.",
  ],
  [
    "วันนี้ไม่ต้องทำทุกอย่างให้เสร็จ",
    "เลือกสิ่งสำคัญที่สุดหนึ่งอย่าง ที่เหลือค่อยวางแผน",
    "One priority is enough.",
    "Choose what matters most and schedule the rest.",
  ],
  [
    "คุณไม่ได้เดินคนเดียว",
    "ส่งคำขอบคุณให้คนที่ช่วยคุณไว้สักคน",
    "You have company on this path.",
    "Thank someone who helped you recently.",
  ],
];
let flippedOn = "";
export function dailyCard(today, t) {
  const n = Math.floor(Date.parse(today) / 86400000);
  const [th, task, en, action] = notes[n % notes.length];
  const back = flippedOn === today;
  return `<button class="daily-note" data-do="flip" aria-pressed="${back}"><span class="paper"><span class="front" aria-hidden="${back}"><small>✦ &nbsp; ${t("กำลังใจวันนี้", "Daily note")}</small><b>${t(th, en)}</b><small>${t("แตะเพื่อพลิกการ์ด", "Tap to flip")} ↻</small></span><span class="back" aria-hidden="${!back}"><small>☀ &nbsp; ${t("ลองทำวันนี้", "Try this today")}</small><b>${t(task, action)}</b><small>${t("พลิกกลับ", "Flip back")} ↻</small></span></span></button>`;
}
export function flip(today) {
  const button = document.querySelector(".daily-note");
  const back = flippedOn !== today;
  flippedOn = back ? today : "";
  button.setAttribute("aria-pressed", back);
  button.querySelector(".front").setAttribute("aria-hidden", back);
  button.querySelector(".back").setAttribute("aria-hidden", !back);
}
