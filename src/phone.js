const pub = import.meta.env.VITE_PUSH_PUBLIC;
const supported = () =>
  pub &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;
const flag = "calendar-push-enabled";
export function phoneButton(t) {
  if (!supported())
    return (
      "<p>" +
      t(
        "หากใช้ iPhone ให้เปิดจากหน้าจอโฮมบน iOS 16.4 ขึ้นไป หรือใช้ Chrome บน Android",
        "Open from Home Screen on iOS 16.4+ or Chrome on Android",
      ) +
      "</p>"
    );
  return (
    '<button class="gold" data-do="phone">' +
    (localStorage.getItem(flag)
      ? t("ปิดการแจ้งเตือนมือถือ", "Disable phone notifications")
      : t("เปิดแจ้งเตือนบนมือถือ", "Enable phone notifications")) +
    "</button><p><small>" +
    t(
      "สรุปรายการใกล้ถึงวันละครั้งช่วงเช้า • เวลาอาจคลาดเคลื่อน",
      "Morning digest when dates are approaching • delivery time varies",
    ) +
    "</small></p>"
  );
}
export async function togglePhone(cloud, t, notice) {
  if (!cloud || !supported()) return;
  const button = document.querySelector("[data-do=phone]");
  button.disabled = true;
  try {
    const disable = localStorage.getItem(flag);
    if (!disable && (await Notification.requestPermission()) !== "granted")
      return notice(
        t(
          "อนุญาตการแจ้งเตือนในตั้งค่าโทรศัพท์ก่อน",
          "Allow notifications in device settings",
        ),
      );
    const sw = await navigator.serviceWorker.ready;
    let sub = await sw.pushManager.getSubscription();
    const device =
      localStorage.getItem("calendar-device") || crypto.randomUUID();
    localStorage.setItem("calendar-device", device);
    if (disable) {
      if (sub) await sub.unsubscribe();
      const { error } = await cloud
        .from("calendar_devices")
        .delete()
        .eq("device", device);
      if (error) throw error;
      localStorage.removeItem(flag);
    } else {
      if (!sub)
        sub = await sw.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: pub,
        });
      const { error } = await cloud
        .from("calendar_devices")
        .upsert({ device, subscription: sub.toJSON() });
      if (error) {
        await sub.unsubscribe();
        throw error;
      }
      localStorage.setItem(flag, "yes");
      await sw.showNotification("Calendar with U", {
        body: t("เปิดรับการแจ้งเตือนแล้ว", "Notifications enabled"),
        icon: "./heart-192.png",
        tag: "calendar-test",
      });
    }
    button.textContent = disable
      ? t("เปิดแจ้งเตือนบนมือถือ", "Enable phone notifications")
      : t("ปิดการแจ้งเตือนมือถือ", "Disable phone notifications");
  } catch {
    notice(
      t(
        "ยังเปิดหรือปิดไม่ได้ ตรวจสิทธิ์และการตั้งค่า Push ใน Supabase",
        "Check notification permissions and Supabase push setup",
      ),
    );
  } finally {
    button.disabled = false;
  }
}
