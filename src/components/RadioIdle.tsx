import { useEffect, useState } from "react";
import { RadioDial } from "@/components/RadioTuner";
import { useFlicker } from "@/hooks/use-flicker";

const POSITIONS = [0.11, 0.24, 0.39, 0.55, 0.68, 0.84];
const TRAVEL_MS = 1100;

type RadioIdleProps = {
  enabled: boolean;
  /** Запуск эфира при включении радио. */
  onEnable: (travelMs: number) => void;
};

/**
 * Радио после праздника: вместо цифр — экран, нарисованный тонкими полосками,
 * шкала и стрелка настройки остаются на месте.
 */
export const RadioIdle = ({ enabled, onEnable }: RadioIdleProps) => {
  const [position, setPosition] = useState(0.55);

  const screenRef = useFlicker<HTMLSpanElement>({
    min: 0.74,
    max: 0.92,
    gapMin: 1200,
    gapMax: 5600,
    enabled,
  });

  useEffect(() => {
    if (!enabled) return;

    // Включили радио — стрелка переезжает на новую станцию, начинается эфир
    const others = POSITIONS.filter((item) => item !== position);
    setPosition(others[Math.floor(Math.random() * others.length)]);
    onEnable(TRAVEL_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  return (
    <section className="flex min-w-0 w-full max-w-3xl flex-1 flex-col items-center font-counter opacity-90">
      <span className="sr-only">Радио</span>

      <div className="relative w-full rounded-2xl border border-gold-soft/30 px-5 py-8 sm:px-8 sm:py-10">
        <RadioDial active position={position} travelMs={TRAVEL_MS} />

        {/* Экран тонкими линиями: пустые полоски вместо цифр */}
        <span aria-hidden="true" className="relative z-10 flex flex-col gap-3">
          <span className="block h-[2px] w-full rounded-full bg-gold-soft/45" />
          <span className="block h-px w-[86%] self-center rounded-full bg-gold-soft/30" />
          <span className="block h-px w-[70%] self-center rounded-full bg-gold-soft/25" />
          <span className="block h-[2px] w-full rounded-full bg-gold-soft/45" />
        </span>

        {/* Янтарное свечение экрана, когда радио включено */}
        <span
          aria-hidden="true"
          className={cnScreen(enabled)}
        >
          <span ref={screenRef} className="screen-panel absolute inset-0 rounded-[1.2rem]" />
        </span>
      </div>
    </section>
  );
};

const cnScreen = (enabled: boolean) =>
  `pointer-events-none absolute -inset-4 z-0 rounded-[1.4rem] transition-opacity duration-700 ease-out ${
    enabled ? "opacity-80" : "opacity-0"
  }`;
