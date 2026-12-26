/**
 * Поздравление показываем только при первом запуске после Нового года.
 * Дальше приложение открывается сразу на открытке с радио.
 */
const KEY = "ny:greeting-seen";

/** Поздравление уже показывали в этом сезоне? */
export const isGreetingSeen = (season: number) => {
  if (typeof window === "undefined") return false;

  try {
    return Number(window.localStorage.getItem(KEY)) === season;
  } catch {
    return false;
  }
};

/** Запоминаем, что поздравление уже показано. */
export const markGreetingSeen = (season: number) => {
  try {
    window.localStorage.setItem(KEY, String(season));
  } catch {
    // Хранилище недоступно — просто покажем ролик ещё раз
  }
};
