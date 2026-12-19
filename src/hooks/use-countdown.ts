import { useEffect, useState } from "react";

/** Владивосток живёт в UTC+10 круглый год (сезонного перевода часов нет). */
export const VLADIVOSTOK_OFFSET_MS = 10 * 60 * 60 * 1000;

export type Countdown = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  targetYear: number;
};

/** Момент наступления Нового года по владивостокскому времени. */
export const getNewYearTarget = (now: number) => {
  const vladivostokYear = new Date(now + VLADIVOSTOK_OFFSET_MS).getUTCFullYear();
  return Date.UTC(vladivostokYear + 1, 0, 1, 0, 0, 0) - VLADIVOSTOK_OFFSET_MS;
};

export const getCountdown = (now: number): Countdown => {
  const target = getNewYearTarget(now);
  const totalSeconds = Math.max(0, Math.floor((target - now) / 1000));

  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    targetYear: new Date(target + VLADIVOSTOK_OFFSET_MS).getUTCFullYear(),
  };
};

export const useCountdown = () => {
  const [countdown, setCountdown] = useState(() => getCountdown(Date.now()));

  useEffect(() => {
    const tick = () =>
      setCountdown((current) => {
        const next = getCountdown(Date.now());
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
  }, []);

  return countdown;
};
