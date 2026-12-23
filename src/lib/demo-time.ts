/**
 * Тестовый сдвиг часов, чтобы проверять новогодние сценарии без ожидания полуночи.
 * Пока идёт подготовка, по умолчанию время «за полторы минуты до Нового года»:
 *   ?at=23:59:30 — за указанное владивостокское время до полуночи
 *   ?demo        — за 10 секунд до Нового года
 *   ?real        — настоящее время, без сдвига
 * Перед настоящим запуском тестовый режим нужно отключить (по умолчанию — настоящее время).
 */
export const getDemoOffset = (newYearTarget: number) => {
  if (typeof window === "undefined") return 0;

  const params = new URLSearchParams(window.location.search);

  if (params.has("real")) return 0;

  let secondsBeforeMidnight = params.has("demo") ? 10 : 90;
  const at = params.get("at");

  if (at) {
    const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(at.trim());

    if (match) {
      const hours = Number(match[1]);
      const minutes = Number(match[2]);
      const seconds = Number(match[3] ?? 0);

      if (hours < 24 && minutes < 60 && seconds < 60) {
        secondsBeforeMidnight = 86_400 - (hours * 3600 + minutes * 60 + seconds);
      }
    }
  }

  return newYearTarget - secondsBeforeMidnight * 1000 - Date.now();
};
