import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { getNewYearTarget } from "@/hooks/use-countdown";

/** За сколько до полуночи показать уведомление. */
const LEAD_MS = 2 * 60 * 1000;

const NOTIFY_ID = 20270101;
const TITLE = "Письмо Деду Морозу";
const BODY = "До Нового Года осталось 2 минуты!";

/**
 * Ставит уведомление в шторку за 2 минуты до Нового года.
 * В Android-приложении оно сработает, даже если приложение закрыто;
 * в браузере — пока страница открыта.
 */
export const scheduleNewYearNotification = async () => {
  try {
    const at = getNewYearTarget() - LEAD_MS;
    if (at <= Date.now()) return;

    if (Capacitor.isNativePlatform()) {
      let permission = await LocalNotifications.checkPermissions();

      if (permission.display !== "granted") {
        permission = await LocalNotifications.requestPermissions();
      }

      if (permission.display !== "granted") return;

      await LocalNotifications.cancel({ notifications: [{ id: NOTIFY_ID }] }).catch(
        () => undefined,
      );

      await LocalNotifications.schedule({
        notifications: [
          {
            id: NOTIFY_ID,
            title: TITLE,
            body: BODY,
            schedule: { at: new Date(at), allowWhileIdle: true },
          },
        ],
      });

      return;
    }

    if (typeof Notification === "undefined") return;

    if (Notification.permission === "default") {
      await Notification.requestPermission();
    }

    if (Notification.permission !== "granted") return;

    window.setTimeout(() => {
      new Notification(TITLE, { body: BODY });
    }, at - Date.now());
  } catch {
    // Не получилось — просто обходимся без уведомления
  }
};
