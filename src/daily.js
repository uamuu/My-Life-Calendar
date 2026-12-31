import { noteFor } from "./messages";
let flippedOn = "";
export function dailyCard(today, t) {
  const [th, task, en, action] = noteFor(today);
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
