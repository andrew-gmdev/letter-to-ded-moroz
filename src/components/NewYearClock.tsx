import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** За сколько до полуночи появляются часы. */
const REVEAL_MS = 60_000;
/** Сколько часы остаются на экране после полуночи. */
const LINGER_MS = 8_000;
const DAY_MS = 86_400_000;

const NUMERALS = Array.from({ length: 12 }, (_, index) => {
  const hour = index + 1;
  const angle = (hour * Math.PI) / 6;

  return {
    hour,
    x: 500 + 322 * Math.sin(angle),
    y: 500 - 322 * Math.cos(angle),
  };
});

const TICKS = Array.from({ length: 60 }, (_, index) => {
  const isHour = index % 5 === 0;

  return {
    index,
    isHour,
    from: isHour ? 82 : 98,
    to: isHour ? 118 : 116,
  };
});

/** Время суток по Владивостоку (мс от полуночи) для момента за `toMidnight` до Нового года. */
const timeOfDayBefore = (toMidnight: number) =>
  (((DAY_MS - toMidnight) % DAY_MS) + DAY_MS) % DAY_MS;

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
        "pointer-events-none absolute inset-0 z-[15] flex select-none flex-col items-center justify-center gap-5 overflow-hidden px-6 transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none sm:gap-7",
        visible ? "scale-100 opacity-100" : "scale-[0.96] opacity-0",
      )}
    >
      {/* Тёмная комната вокруг часов */}
      <div className="absolute inset-0 bg-[radial-gradient(130%_90%_at_50%_38%,hsl(22_42%_20%_/_0.96),hsl(20_40%_9%_/_0.985))] backdrop-blur-[6px]" />

      {/* Золотое сияние в момент боя */}
      <div
        className={cn(
          "absolute left-1/2 top-1/2 aspect-square w-[min(170vw,170vh)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,hsl(42_96%_74%_/_0.5),hsl(38_92%_62%_/_0.2)_36%,transparent_64%)] opacity-0 blur-3xl",
          struck && "clock-chime",
        )}
      />

      <p className="text-glow relative z-10 font-display text-[clamp(1.7rem,5.6vw,3.1rem)] leading-none text-gold-soft">
        Новогодние часы
      </p>

      <svg
        viewBox="0 0 1000 1000"
        role="img"
        aria-label="Часы, отбивающие Новый год"
        className="relative z-10 w-[min(88vw,60vh)] max-w-[680px] drop-shadow-[0_28px_60px_rgba(8,4,2,0.62)]"
      >
        <defs>
          <radialGradient id="clock-face" cx="40%" cy="32%" r="76%">
            <stop offset="0%" stopColor="hsl(40 70% 96%)" />
            <stop offset="58%" stopColor="hsl(39 60% 90%)" />
            <stop offset="100%" stopColor="hsl(34 44% 77%)" />
          </radialGradient>
          <linearGradient id="clock-bezel" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="hsl(44 76% 74%)" />
            <stop offset="36%" stopColor="hsl(38 60% 54%)" />
            <stop offset="68%" stopColor="hsl(31 52% 33%)" />
            <stop offset="100%" stopColor="hsl(43 70% 66%)" />
          </linearGradient>
          <radialGradient id="clock-hub" cx="36%" cy="30%" r="72%">
            <stop offset="0%" stopColor="hsl(44 78% 76%)" />
            <stop offset="100%" stopColor="hsl(32 54% 36%)" />
          </radialGradient>
        </defs>

        {/* Корпус и циферблат */}
        <circle cx="500" cy="500" r="488" fill="url(#clock-bezel)" />
        <circle
          cx="500"
          cy="500"
          r="488"
          fill="none"
          stroke="hsl(26 40% 18%)"
          strokeOpacity="0.5"
          strokeWidth="6"
        />
        <circle cx="500" cy="500" r="442" fill="url(#clock-face)" />
        <circle
          cx="500"
          cy="500"
          r="442"
          fill="none"
          stroke="hsl(28 38% 26%)"
          strokeOpacity="0.36"
          strokeWidth="12"
        />

        {/* Минутная шкала */}
        <g>
          {TICKS.map((tick) => (
            <line
              key={tick.index}
              x1="500"
              y1={tick.from}
              x2="500"
              y2={tick.to}
              stroke={tick.isHour ? "hsl(355 62% 34%)" : "hsl(28 30% 30%)"}
              strokeOpacity={tick.isHour ? 0.92 : 0.5}
              strokeWidth={tick.isHour ? 14 : 5}
              strokeLinecap="round"
              transform={`rotate(${tick.index * 6} 500 500)`}
            />
          ))}
        </g>

        {/* Декоративное кольцо внутри циферблата */}
        <circle
          cx="500"
          cy="500"
          r="258"
          fill="none"
          stroke="hsl(38 58% 42%)"
          strokeOpacity="0.45"
          strokeWidth="4"
          strokeDasharray="3 15"
          strokeLinecap="round"
        />

        {/* Цифры */}
        <g className="fill-ink font-counter" fontWeight={300} fontSize="96">
          {NUMERALS.map((numeral) => (
            <text
              key={numeral.hour}
              x={numeral.x}
              y={numeral.y}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {numeral.hour}
            </text>
          ))}
        </g>

        <text
          x="500"
          y="690"
          textAnchor="middle"
          className="fill-gold font-counter"
          fontWeight={400}
          fontSize="30"
          letterSpacing="7"
          opacity="0.75"
        >
          ВЛАДИВОСТОК
        </text>

        {/* Часовая стрелка */}
        <g className="clock-hand clock-hand--slow" style={{ transform: `rotate(${hourAngle}deg)` }}>
          <rect x="485" y="286" width="30" height="258" rx="15" fill="hsl(20 38% 15%)" />
        </g>

        {/* Минутная стрелка */}
        <g
          className="clock-hand clock-hand--slow"
          style={{ transform: `rotate(${minuteAngle}deg)` }}
        >
          <rect x="490" y="176" width="20" height="400" rx="10" fill="hsl(20 38% 15%)" />
        </g>

        {/* Секундная стрелка */}
        <g className="clock-hand" style={{ transform: `rotate(${secondAngle}deg)` }}>
          <rect x="496" y="112" width="8" height="466" rx="4" fill="hsl(355 66% 42%)" />
          <circle cx="500" cy="574" r="16" fill="hsl(355 66% 42%)" />
        </g>

        {/* Ось стрелок */}
        <circle cx="500" cy="500" r="27" fill="hsl(20 38% 15%)" />
        <circle cx="500" cy="500" r="13" fill="url(#clock-hub)" />
        <circle cx="500" cy="500" r="5" fill="hsl(355 66% 42%)" />

        {/* Блик на стекле */}
        <ellipse
          cx="410"
          cy="330"
          rx="200"
          ry="128"
          fill="hsl(0 0% 100%)"
          opacity="0.1"
          transform="rotate(-32 410 330)"
        />
      </svg>
    </div>
  );
};
