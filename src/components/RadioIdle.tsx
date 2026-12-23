import { useEffect, useState, type CSSProperties } from "react";
import { RadioDial } from "@/components/RadioTuner";
import { useFlicker } from "@/hooks/use-flicker";
import { cn } from "@/lib/utils";

/** Ретро-шкала УКВ: частоты советского диапазона. */
const STATIONS = [
  { pos: 0.09, freq: "66.2" },
  { pos: 0.23, freq: "67.4" },
  { pos: 0.38, freq: "68.8" },
  { pos: 0.54, freq: "70.1" },
  { pos: 0.7, freq: "71.5" },
  { pos: 0.86, freq: "73.0" },
];

/** Высоты вертикальных полос экрана (в процентах). */
const BARS = [38, 62, 46, 78, 54, 92, 64, 74, 48, 84, 58, 70, 42, 88, 50, 66, 40, 60];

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
};

/**
 * Радио после праздника: вместо отсчёта — экран с вертикальными полосками и частотой
 * станции, шкала и стрелка настройки всегда на месте. Тап по экрану переключает станцию.
 */
export const RadioIdle = ({ enabled, onEnable }: RadioIdleProps) => {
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

  // Включили радио — стрелка переезжает на новую станцию, начинается эфир
  useEffect(() => {
    if (!enabled) return;

    tune();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  return (
    <section className="flex min-w-0 w-full max-w-3xl flex-1 flex-col items-center font-counter opacity-90">
      <span className="sr-only">Радио</span>

      <button
        type="button"
        onClick={tune}
        aria-label="Переключить радиостанцию"
        className="relative block h-[clamp(4.4rem,17.5vw,6.8rem)] w-full cursor-pointer select-none rounded-2xl border border-gold-soft/30 [-webkit-tap-highlight-color:transparent] focus:outline-none"
      >
        <RadioDial active position={STATIONS[station].pos} travelMs={travelMs} />

        {/* Экран: вертикальные полосы и частота станции */}
        <span className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden rounded-2xl px-5 sm:px-8">
          <span
            aria-hidden="true"
            className="absolute inset-x-5 bottom-0 top-6 flex items-end justify-between sm:inset-x-8"
          >
            {BARS.map((height, index) => (
              <span
                key={index}
                className={cn(
                  "block w-px rounded-full bg-gold-soft/45",
                  enabled && "eq-bar",
                )}
                style={
                  {
                    height: `${height}%`,
                    "--eq-delay": `${(index % 7) * 90}ms`,
                    "--eq-dur": `${700 + (index % 5) * 90}ms`,
                  } as CSSProperties
                }
              />
            ))}
          </span>

          <span className="text-glow relative z-10 flex items-baseline gap-1.5">
            <span className="dial-digit text-[clamp(1.9rem,7.4vw,3.1rem)] font-light leading-none tabular-nums">
              {STATIONS[station].freq}
            </span>
            <span className="text-[0.6rem] leading-none tracking-[0.28em] text-gold-soft/80 sm:text-[0.72rem]">
              УКВ
            </span>
          </span>
        </span>

        {/* Янтарное свечение экрана, когда радио включено */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -inset-4 z-0 rounded-[1.4rem] transition-opacity duration-700 ease-out",
            enabled ? "opacity-80" : "opacity-0",
          )}
        >
          <span ref={screenRef} className="screen-panel absolute inset-0 rounded-[1.2rem]" />
        </span>
      </button>
    </section>
  );
};
