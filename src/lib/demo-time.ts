/**
 * Тестовый сдвиг часов, чтобы проверять новогодние сценарии без ожидания полуночи.
 * Включается потайным жестом в приложении (семь тапов по году) или пометками в адресе:
 *   ?at=23:59:30 — за указанное владивостокское время до полуночи
 *   ?demo        — за 10 секунд до Нового года
 *   ?real        — настоящее время, без сдвига
 * По умолчанию — настоящее время.
 */
const TEST_KEY = "ny:test-seconds";

/** Сколько секунд до Нового года в тестовом режиме из приложения. */
export const TEST_SECONDS = 180;

/** Сохранённое тестовое время (секунд до полуночи) или null, если режим выключен. */
export const getStoredTestSeconds = () => {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(TEST_KEY);
    const value = Number(raw);

    return raw !== null && Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
};

/** Включает или выключает тестовый режим из приложения. */
export const setStoredTestSeconds = (seconds: number | null) => {
  try {
    if (seconds === null) window.localStorage.removeItem(TEST_KEY);
    else window.localStorage.setItem(TEST_KEY, String(seconds));
  } catch {
    // Хранилище недоступно — тестовый режим просто не запомнится
  }
};

export const getDemoOffset = (newYearTarget: number) => {
  if (typeof window === "undefined") return 0;

  const params = new URLSearchParams(window.location.search);
  let secondsBeforeMidnight: number | null = null;

  if (params.has("real")) return 0;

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

  if (secondsBeforeMidnight === null) {
    secondsBeforeMidnight = getStoredTestSeconds();
  }

  if (secondsBeforeMidnight === null) return 0;

  return newYearTarget - secondsBeforeMidnight * 1000 - Date.now();
};
