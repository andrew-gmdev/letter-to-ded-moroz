import { useEffect, useRef, useState } from "react";
import clockBg from "@/assets/clock-bg.png";
import frostGlass from "@/assets/frost-glass-2.jpg";
import { cn } from "@/lib/utils";

/** За сколько до полуночи появляются часы. */
const REVEAL_MS = 60_000;
/** Сколько часы остаются на экране после полуночи. */
const LINGER_MS = 8_000;
const DAY_MS = 86_400_000;

/** Время суток по Владивостоку (мс от полуночи) для момента за `toMidnight` до Нового года. */
const timeOfDayBefore = (toMidnight: number) =>
  (((DAY_MS - toMidnight) % DAY_MS) + DAY_MS) % DAY_MS;

const HAND_SHADOW = "drop-shadow-[0_4px_6px_rgba(24,12,6,0.38)]";
const HOUR_FILL = "hsl(22 34% 15%)";
const SECOND_FILL = "hsl(352 64% 42%)";

type NewYearClockProps = {
  /** Сколько миллисекунд осталось до полуночи по Владивостоку. */
  msLeft: number;
};

/**
 * Новогодние часы: всплывают на весь экран за минуту до полуночи — как следующий
 * кадр слайдшоу, через морозное стекло. В 00:00 отбивают (событие `midnight`
 * на window) и ещё немного тают.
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
        "pointer-events-none absolute inset-0 z-[15] select-none overflow-hidden transition-opacity ease-out motion-reduce:transition-none",
        visible ? "opacity-100 duration-700" : "opacity-0 duration-[1600ms]",
      )}
    >
      {/* Открытка с часами и стрелки в одних координатах: стрелки всегда попадают в центр */}
      <div className={cn("absolute inset-0", visible && "clock-scene")}>
        <img
          src={clockBg}
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />

        <svg
          viewBox="0 0 1088 1920"
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label="Новогодние часы"
          className="absolute inset-0 h-full w-full"
        >
          {/* Часовая стрелка */}
          <g
            className={cn("clock-hand clock-hand--slow", HAND_SHADOW)}
            style={{ transform: `rotate(${hourAngle}deg)` }}
          >
            <path
              d="M535 783 L544 868 L543 929 L527 929 L526 868 Z"
              fill={HOUR_FILL}
              stroke={HOUR_FILL}
              strokeWidth="9"
              strokeLinejoin="round"
            />
          </g>

          {/* Минутная стрелка */}
          <g
            className={cn("clock-hand clock-hand--slow", HAND_SHADOW)}
            style={{ transform: `rotate(${minuteAngle}deg)` }}
          >
            <path
              d="M535 731 L542.5 858 L542 937 L528 937 L527.5 858 Z"
              fill={HOUR_FILL}
              stroke={HOUR_FILL}
              strokeWidth="7"
              strokeLinejoin="round"
            />
          </g>

          {/* Секундная стрелка */}
          <g
            className={cn("clock-hand", HAND_SHADOW)}
            style={{ transform: `rotate(${secondAngle}deg)` }}
          >
            <rect x="533.25" y="717" width="3.5" height="234" rx="1.75" fill={SECOND_FILL} />
            <circle cx="535" cy="949" r="8" fill={SECOND_FILL} />
          </g>

          {/* Ось стрелок */}
          <circle cx="535" cy="903" r="13" fill={HOUR_FILL} />
          <circle cx="535" cy="903" r="6" fill="hsl(38 62% 52%)" />
        </svg>

        {/* Золотое сияние в момент боя */}
        <div
          className={cn(
            "absolute left-1/2 top-1/2 aspect-square w-[min(170vw,170vh)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,hsl(42_96%_80%_/_0.55),hsl(38_92%_68%_/_0.22)_36%,transparent_64%)] opacity-0 mix-blend-screen blur-3xl",
            struck && "clock-chime",
          )}
        />
      </div>

      {/* Морозное стекло: экран сначала затягивает вуаль, затем она тает, открывая часы */}
      {visible && (
        <div
          aria-hidden="true"
          className="clock-veil absolute inset-0 overflow-hidden bg-paper"
        >
          <img
            src={frostGlass}
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-45"
          />
        </div>
      )}
    </div>
  );
};
