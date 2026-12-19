import { useEffect, useRef, useState } from "react";
import clockBg from "@/assets/clock-bg.png";
import { cn } from "@/lib/utils";

/** За сколько до полуночи появляются часы. */
const REVEAL_MS = 60_000;
/** Сколько часы остаются на экране после полуночи. */
const LINGER_MS = 8_000;
const DAY_MS = 86_400_000;

/** Время суток по Владивостоку (мс от полуночи) для момента за `toMidnight` до Нового года. */
const timeOfDayBefore = (toMidnight: number) =>
  (((DAY_MS - toMidnight) % DAY_MS) + DAY_MS) % DAY_MS;

const HAND_SHADOW = "drop-shadow-[0_10px_14px_rgba(24,12,6,0.42)]";
const HOUR_FILL = "hsl(20 34% 13%)";
const MINUTE_FILL = "hsl(20 34% 13%)";
const SECOND_FILL = "hsl(353 68% 44%)";

type NewYearClockProps = {
  /** Сколько миллисекунд осталось до полуночи по Владивостоку. */
  msLeft: number;
};

/**
 * Новогодние часы: всплывают на весь экран за минуту до полуночи,
 * в 00:00 отбивают (событие `midnight` на window) и ещё немного тают.
 */
export const NewYearClock = ({ msLeft }: NewYearClockProps) => {
  const [visible, setVisible] = useState(false);
  const [struck, setStruck] = useState(false);
  const [timeMs, setTimeMs] = useState(0);
  const startRef = useRef<{ remaining: number; at: number } | null>(null);

  // Всплываем ровно за минуту до Нового года
  useEffect(() => {
    if (startRef.current || msLeft <= 0 || msLeft > REVEAL_MS) return;

    startRef.current = { remaining: msLeft, at: performance.now() };
    setTimeMs(Math.floor(timeOfDayBefore(msLeft) / 1000) * 1000);
    setVisible(true);
  }, [msLeft]);

  // Собственный ход часов: секундная стрелка шагает раз в секунду, в полночь — бой
  useEffect(() => {
    if (!visible) return;

    const start = startRef.current;
    if (!start) return;

    let raf = 0;
    let lastSecond = -1;
    let fired = false;
    let hideTimer: number | undefined;

    const step = () => {
      const toMidnight = start.remaining - (performance.now() - start.at);

      if (toMidnight <= -LINGER_MS) {
        setVisible(false);
        return;
      }

      if (!fired && toMidnight <= 0) {
        fired = true;
        setStruck(true);
        window.dispatchEvent(new CustomEvent("midnight"));
        hideTimer = window.setTimeout(() => setStruck(false), 6500);
      }

      const second = Math.floor(timeOfDayBefore(toMidnight) / 1000);

      if (second !== lastSecond) {
        lastSecond = second;
        setTimeMs(second * 1000);
      }

      raf = window.requestAnimationFrame(step);
    };

    raf = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(hideTimer);
    };
  }, [visible]);

  const totalMinutes = Math.floor(timeMs / 60_000);
  const secondAngle = (Math.floor(timeMs / 1000) % 60) * 6;
  const minuteAngle = (totalMinutes % 60) * 6;
  const hourAngle = ((totalMinutes / 60) % 12) * 30;

  return (
    <div
      aria-hidden={!visible}
      className={cn(
        "pointer-events-none absolute inset-0 z-[15] select-none overflow-hidden transition-opacity duration-700 ease-out motion-reduce:transition-none",
        visible ? "opacity-100" : "opacity-0",
      )}
    >
      {/* Размытая подложка из того же фона, чтобы часы занимали весь экран */}
      <div
        aria-hidden="true"
        className="absolute inset-0 scale-110 bg-cover bg-center opacity-90 blur-2xl brightness-[0.72]"
        style={{ backgroundImage: `url(${clockBg})` }}
      />

      {/* Фон с циферблатом и стрелки в одних координатах: стрелки всегда попадают в центр */}
      <svg
        viewBox="0 0 1088 1920"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Новогодние часы"
        className="absolute inset-0 h-full w-full"
      >
        <image href={clockBg} width="1088" height="1920" />

        {/* Часовая стрелка */}
        <g
          className={cn("clock-hand clock-hand--slow", HAND_SHADOW)}
          style={{ transform: `rotate(${hourAngle}deg)` }}
        >
          <path
            d="M535 692 L549 862 L549 934 L521 934 L521 862 Z"
            fill={HOUR_FILL}
            stroke={HOUR_FILL}
            strokeWidth="10"
            strokeLinejoin="round"
          />
        </g>

        {/* Минутная стрелка */}
        <g
          className={cn("clock-hand clock-hand--slow", HAND_SHADOW)}
          style={{ transform: `rotate(${minuteAngle}deg)` }}
        >
          <path
            d="M535 562 L546 876 L546 950 L524 950 L524 876 Z"
            fill={MINUTE_FILL}
            stroke={MINUTE_FILL}
            strokeWidth="8"
            strokeLinejoin="round"
          />
        </g>

        {/* Секундная стрелка */}
        <g className={cn("clock-hand", HAND_SHADOW)} style={{ transform: `rotate(${secondAngle}deg)` }}>
          <rect x="532.5" y="548" width="5" height="424" rx="2.5" fill={SECOND_FILL} />
          <circle cx="535" cy="972" r="13" fill={SECOND_FILL} />
        </g>

        {/* Ось стрелок */}
        <circle cx="535" cy="903" r="19" fill="hsl(38 62% 52%)" />
        <circle cx="535" cy="903" r="9" fill="hsl(28 50% 22%)" />
      </svg>

      {/* Золотое сияние в момент боя */}
      <div
        className={cn(
          "absolute left-1/2 top-1/2 aspect-square w-[min(170vw,170vh)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,hsl(42_96%_74%_/_0.5),hsl(38_92%_62%_/_0.2)_36%,transparent_64%)] opacity-0 mix-blend-screen blur-3xl",
          struck && "clock-chime",
        )}
      />
    </div>
  );
};
