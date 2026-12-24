import { useEffect, useState } from "react";
import { useFlicker } from "@/hooks/use-flicker";
import { cn } from "@/lib/utils";

const UKV_MIN = 65.6;
const UKV_MAX = 74.4;

/** Станции УКВ: частота и её место на шкале. */
const STATIONS = [66.2, 67.4, 68.8, 70.1, 71.5, 73.0].map((freq) => ({
  freq,
  pos: (freq - UKV_MIN) / (UKV_MAX - UKV_MIN),
}));

/** Цифры верхней шкалы (УКВ, МГц) и нижней (длинные волны, кГц). */
const UKV_LABELS = ["66", "67", "68", "69", "70", "71", "72", "73", "74"];
const DV_LABELS = ["150", "180", "210", "240", "270", "300", "330", "360", "400"];

/** Верхние деления шкалы: 17 штрихов, каждый четвёртый — высокий. */
const SCALE_TICKS = Array.from({ length: 17 }, (_, index) => ({
  x: 110 + index * 47.5,
  major: index % 4 === 0,
}));

/** Полосы настройки в середине панели. */
const BAND_DASHES = Array.from({ length: 9 }, (_, index) => 78 + index * 95);

const GOLD = "#e6cf96";

/** Случайная станция: не текущая и не соседняя, чтобы ход стрелки не угадывался. */
const pickStation = (current: number) => {
  const all = STATIONS.map((_, index) => index);
  const far = all.filter((index) => Math.abs(index - current) > 1);
  const pool = far.length > 0 ? far : all.filter((index) => index !== current);

  return pool[Math.floor(Math.random() * pool.length)];
};

type RadioIdleProps = {
  enabled: boolean;
  /** Запуск эфира и шума настройки. */
  onEnable: (travelMs: number) => void;
  /** Включение радио, если оно выключено. */
  onToggle: () => void;
};

/**
 * Радио после праздника: лицевая панель приёмника — сверху УКВ, снизу длинные волны,
 * посередине полоса настройки и наша светящаяся стрелка. Тап переключает станцию.
 */
export const RadioIdle = ({ enabled, onEnable, onToggle }: RadioIdleProps) => {
  const [station, setStation] = useState(3);
  const [travelMs, setTravelMs] = useState(1100);

  const screenRef = useFlicker<HTMLSpanElement>({
    min: 0.74,
    max: 0.92,
    gapMin: 1200,
    gapMax: 5600,
    enabled,
  });

  const tune = () => {
    const nextStation = pickStation(station);
    const nextTravel = 900 + Math.round(Math.random() * 700);

    setStation(nextStation);
    setTravelMs(nextTravel);
    onEnable(nextTravel);
  };

  // Включили радио — стрелка один раз переезжает на новую станцию, начинается эфир
  useEffect(() => {
    if (!enabled) return;

    tune();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  /** Тап по выключенной панели просто включает радио; включённая — переключает станцию. */
  const handleTap = () => {
    if (!enabled) {
      onToggle();
      return;
    }

    tune();
  };

  return (
    <section
      className={cn(
        "flex min-w-0 w-full max-w-3xl flex-1 flex-col items-center font-counter transition-opacity duration-700 ease-out motion-reduce:transition-none",
        enabled ? "opacity-90" : "opacity-45",
      )}
    >
      <span className="sr-only">Радио</span>

      <button
        type="button"
        onClick={handleTap}
        aria-label={enabled ? "Переключить радиостанцию" : "Включить радио"}
        className="relative mx-auto block aspect-[10/3] w-full max-w-[620px] cursor-pointer select-none [-webkit-tap-highlight-color:transparent] focus:outline-none"
      >
        {/* Янтарное свечение панели, когда радио включено */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -inset-4 z-0 rounded-[1.4rem] transition-opacity duration-700 ease-out",
            enabled ? "opacity-80" : "opacity-0",
          )}
        >
          <span ref={screenRef} className="screen-panel absolute inset-0 rounded-[1.2rem]" />
        </span>

        <svg
          viewBox="0 0 1000 300"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <filter id="ny-radio-glow" x="-20%" y="-200%" width="140%" height="500%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Панель приёмника */}
          <rect
            x="8"
            y="8"
            width="984"
            height="284"
            rx="38"
            fill="rgba(25,18,12,0.38)"
            stroke={GOLD}
            strokeOpacity="0.55"
            strokeWidth="2"
          />

          {/* Верхние деления шкалы */}
          {SCALE_TICKS.map((tick) => (
            <line
              key={tick.x}
              x1={tick.x}
              y1="34"
              x2={tick.x}
              y2={tick.major ? 60 : 52}
              stroke={GOLD}
              strokeOpacity="0.8"
              strokeWidth={tick.major ? 2.4 : 1.6}
            />
          ))}

          {/* Частоты УКВ */}
          <g
            fill={GOLD}
            fontSize="30"
            fontWeight="500"
            textAnchor="middle"
            className="font-counter"
          >
            {UKV_LABELS.map((label, index) => (
              <text key={label} x={110 + index * 95} y="100">
                {label}
              </text>
            ))}

            {/* Длинные волны */}
            {DV_LABELS.map((label, index) => (
              <text key={label} x={110 + index * 95} y="236">
                {label}
              </text>
            ))}
          </g>

          {/* Полоса настройки */}
          <g filter="url(#ny-radio-glow)">
            {BAND_DASHES.map((x) => (
              <g key={x}>
                <rect x={x} y="130.5" width="64" height="4" rx="2" fill={GOLD} opacity="0.85" />
                <rect x={x} y="164.5" width="64" height="4" rx="2" fill={GOLD} opacity="0.85" />
              </g>
            ))}
            <rect x="65" y="145" width="850" height="9" rx="4.5" fill={GOLD} />
          </g>
        </svg>

        {/* Наша светящаяся стрелка настройки */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[8%] left-[6.5%] right-[8.5%] top-[8%]"
        >
          <span
            className="absolute inset-0 block transition-transform ease-[cubic-bezier(0.34,1.35,0.64,1)] will-change-transform"
            style={{
              transform: `translate3d(${STATIONS[station].pos * 100}%, 0, 0)`,
              transitionDuration: `${travelMs}ms`,
            }}
          >
            <span className="absolute bottom-0 left-0 top-0 block w-[2px] -translate-x-1/2 rounded-full bg-[linear-gradient(to_bottom,transparent_0%,rgba(255,86,64,0.85)_14%,rgba(255,136,106,0.98)_50%,rgba(255,86,64,0.85)_86%,transparent_100%)] shadow-[0_0_6px_rgba(255,96,72,0.85),0_0_20px_rgba(255,64,44,0.6),0_0_44px_rgba(255,64,44,0.35)]" />
            <span className="absolute bottom-[8%] left-0 top-[8%] block w-[3px] -translate-x-1/2 rounded-full bg-[linear-gradient(to_bottom,rgba(255,170,140,0)_0%,rgba(255,196,170,0.75)_18%,rgba(255,236,220,0.9)_50%,rgba(255,196,170,0.75)_82%,rgba(255,170,140,0)_100%)] blur-[1px]" />
          </span>
        </span>

      </button>
    </section>
  );
};
