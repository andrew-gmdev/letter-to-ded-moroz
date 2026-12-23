import { useEffect, useState } from "react";
import { RadioDial } from "@/components/RadioTuner";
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
 * Радио после праздника: вместо отсчёта — шкала приёмника в две полосы, как на старых
 * радиолах: сверху УКВ, снизу длинные волны, между ними полоса настройки и наша стрелка.
 * Тап по экрану переключает станцию.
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

  /** Тап по выключенному экрану просто включает радио; включённый — переключает станцию. */
  const handleTap = () => {
    if (!enabled) {
      onToggle();
      return;
    }

    tune();
  };

  return (
    <section className="flex min-w-0 w-full max-w-3xl flex-1 flex-col items-center gap-3 font-counter opacity-90 sm:gap-5">
      <span className="sr-only">Радио</span>

      <button
        type="button"
        onClick={handleTap}
        aria-label={enabled ? "Переключить радиостанцию" : "Включить радио"}
        className="relative block h-[clamp(5.6rem,21vw,8rem)] w-full cursor-pointer select-none rounded-2xl border border-gold-soft/30 [-webkit-tap-highlight-color:transparent] focus:outline-none"
      >
        {/* Шкала приёмника: УКВ сверху, длинные волны снизу, меж ними полоса настройки */}
        <span
          aria-hidden="true"
          className="absolute inset-x-5 bottom-3 top-4 flex flex-col justify-between sm:inset-x-8"
        >
          <span className="grid grid-cols-9 text-center text-[clamp(0.6rem,2.5vw,0.86rem)] font-light leading-none text-gold-soft/85">
            {UKV_LABELS.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </span>

          <span className="flex flex-col gap-1">
            <span className="block h-[2px] w-full rounded-full bg-gold-soft/45 shadow-[0_0_8px_hsl(40_72%_76%_/_0.35)]" />
            <span className="block h-px w-full bg-gold-soft/25" />
          </span>

          <span className="grid grid-cols-9 text-center text-[clamp(0.58rem,2.4vw,0.82rem)] font-light leading-none text-gold-soft/75">
            {DV_LABELS.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </span>
        </span>

        {/* Шкала с делениями и наша стрелка внутри экрана */}
        <RadioDial active inside position={STATIONS[station].pos} travelMs={travelMs} />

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
