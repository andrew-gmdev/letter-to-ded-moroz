/**
 * Сдвиг часов для проверки новогодних сценариев без ожидания полуночи.
 * По умолчанию время «за 2 минуты до Нового года», чтобы часы можно было увидеть сразу:
 *   ?demo        — за 10 секунд до Нового года
 *   ?at=23:59:30 — за указанное владивостокское время до полуночи
 *   ?real        — настоящее время, без сдвига
 */
export const getDemoOffset = (newYearTarget: number) => {
  if (typeof window === "undefined") return 0;

  const params = new URLSearchParams(window.location.search);

  if (params.has("real")) return 0;

  const at = params.get("at");
  let secondsBeforeMidnight = 120;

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
  } else if (params.has("demo")) {
    secondsBeforeMidnight = 10;
  }

  return newYearTarget - secondsBeforeMidnight * 1000 - Date.now();
};
