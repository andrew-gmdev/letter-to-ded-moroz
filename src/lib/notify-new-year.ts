import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { getNewYearTarget } from "@/hooks/use-countdown";
import { getDemoOffset } from "@/lib/demo-time";

/** За сколько до полуночи показать уведомление. */
const LEAD_MS = 2 * 60 * 1000;

const NOTIFY_ID = 20270101;
const TITLE = "Письмо Деду Морозу";
const BODY = "До Нового Года осталось 2 минуты!";

/** Помним, что уже один раз показывали системное окно «Будильники и напоминания». */
const EXACT_ASKED_KEY = "ny-exact-alarm-asked";

/**
 * Ставит уведомление в шторку за 2 минуты до Нового года.
 * В Android-приложении оно сработает, даже если приложение закрыто;
 * в браузере — пока страница открыта.
 */
export const scheduleNewYearNotification = async () => {
  try {
    // В тестовом режиме полночь наступает раньше — уведомление идёт за ней
    const target = getNewYearTarget();
    const at = target - getDemoOffset(target) - LEAD_MS;
    if (at <= Date.now()) return;

    if (Capacitor.isNativePlatform()) {
      let permission = await LocalNotifications.checkPermissions();

      if (permission.display !== "granted") {
        permission = await LocalNotifications.requestPermissions();
      }

      if (permission.display !== "granted") return;

      // Точный будильник: без него система, когда приложение выгружено из памяти,
      // откладывает напоминание. Если разрешения нет — один раз открываем системное
      // окно «Будильники и напоминания», чтобы его выдали
      try {
        const exact = await LocalNotifications.checkExactNotificationSetting();

        if (exact.exact_alarm !== "granted" && !localStorage.getItem(EXACT_ASKED_KEY)) {
          localStorage.setItem(EXACT_ASKED_KEY, "1");
          await LocalNotifications.changeExactNotificationSetting();
        }
      } catch {
        // на этой версии Android такого разрешения нет — просто идём дальше
      }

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
