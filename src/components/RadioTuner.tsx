import type { Ref } from "react";
import { cn } from "@/lib/utils";

type RadioDialProps = {
  /** Показывать ли шкалу и стрелку. */
  active: boolean;
  /** Положение стрелки на шкале: 0 — левый край, 1 — правый. */
  position: number;
  /** Сколько миллисекунд стрелка едет до нового положения. */
  travelMs: number;
  /** Держать шкалу и стрелку внутри экрана, а не над ним. */
  inside?: boolean;
  /** Ссылка на стрелку — по ней считаются «искры» на цифрах. */
  needleRef?: Ref<HTMLSpanElement>;
};

/** Шкала настройки и тонкая светящаяся стрелка позади счётчика. */
export const RadioDial = ({ active, position, travelMs, inside, needleRef }: RadioDialProps) => (
  <span
    aria-hidden="true"
    className={cn(
      "pointer-events-none absolute block transition-opacity duration-500 ease-out",
      inside ? "bottom-1 left-4 right-4 top-1" : "-bottom-2 -top-3 inset-x-0",
      active ? "opacity-100" : "opacity-0",
    )}
  >
    {/* Деления шкалы */}
    <span className="dial-scale absolute inset-x-0 top-0 block h-2.5" />

    {/* Стрелка настройки: едет трансформом, без пересчёта вёрстки */}
    <span
      className="pointer-events-none absolute inset-0 block transition-transform ease-[cubic-bezier(0.34,1.35,0.64,1)] will-change-transform"
      style={{
        transform: `translate3d(${position * 100}%, 0, 0)`,
        transitionDuration: `${travelMs}ms`,
      }}
    >
      <span
        ref={needleRef}
        className="absolute bottom-0 left-0 top-0 block w-[2px] -translate-x-1/2 rounded-full bg-[linear-gradient(to_bottom,transparent_0%,rgba(255,86,64,0.85)_14%,rgba(255,136,106,0.98)_50%,rgba(255,86,64,0.85)_86%,transparent_100%)] shadow-[0_0_6px_rgba(255,96,72,0.85),0_0_20px_rgba(255,64,44,0.6),0_0_44px_rgba(255,64,44,0.35)]"
      />
    </span>
  </span>
);
