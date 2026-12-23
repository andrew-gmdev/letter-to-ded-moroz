/**
 * Тестовый сдвиг часов, чтобы проверять новогодние сценарии без ожидания полуночи:
 *   ?demo        — за 10 секунд до Нового года
 *   ?at=23:59:30 — за указанное владивостокское время до полуночи
 * Без этих пометок время настоящее.
 */
export const getDemoOffset = (newYearTarget: number) => {
  if (typeof window === "undefined") return 0;

  const params = new URLSearchParams(window.location.search);
  let secondsBeforeMidnight: number | null = null;

  if (params.has("demo")) {
    secondsBeforeMidnight = 10;
  }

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

  if (secondsBeforeMidnight === null) return 0;

  return newYearTarget - secondsBeforeMidnight * 1000 - Date.now();
};
