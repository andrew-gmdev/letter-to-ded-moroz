import { useEffect, useState } from "react";
import { getDemoOffset } from "@/lib/demo-time";

/** Владивосток живёт в UTC+10 круглый год (сезонного перевода часов нет). */
export const VLADIVOSTOK_OFFSET_MS = 10 * 60 * 60 * 1000;

export type Countdown = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  targetYear: number;
  /** Момент полуночи по часам приложения (с учётом тестового сдвига). */
  targetEpoch: number;
  /** Сколько миллисекунд осталось до полуночи. */
  msLeft: number;
};

/** Год Нового года, к которому готовится приложение. */
export const SEASON_YEAR = 2027;

/** Момент наступления Нового года по владивостокскому времени. */
export const getNewYearTarget = () =>
  Date.UTC(SEASON_YEAR, 0, 1, 0, 0, 0) - VLADIVOSTOK_OFFSET_MS;

export const getCountdown = (now: number, target = getNewYearTarget()): Countdown => {
  const totalSeconds = Math.max(0, Math.floor((target - now) / 1000));

  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,

    targetYear: new Date(target + VLADIVOSTOK_OFFSET_MS).getUTCFullYear(),
    targetEpoch: target,
    msLeft: Math.max(0, target - now),
  };
};

export const useCountdown = () => {
  // Цель и сдвиг часов фиксируем один раз при запуске: в полночь отсчёт не должен
  // перескакивать на следующий год, иначе часы и салют оборвутся
  const [{ offset, target }] = useState(() => {
    const newYearTarget = getNewYearTarget();
    const demoOffset = getDemoOffset(newYearTarget);

    return { offset: demoOffset, target: newYearTarget };
  });

  const [countdown, setCountdown] = useState(() => getCountdown(Date.now() + offset, target));

  useEffect(() => {
    const tick = () =>
      setCountdown((current) => {
        const next = getCountdown(Date.now() + offset, target);
        // Цифры меняются раз в секунду: пока они те же, экран не перерисовываем
        return next.days === current.days &&
          next.hours === current.hours &&
          next.minutes === current.minutes &&
          next.seconds === current.seconds
          ? current
          : next;
      });

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [offset, target]);

  // isLive — идёт настоящее время, а не тестовый сдвиг часов
  return { ...countdown, isLive: offset === 0 };
};
