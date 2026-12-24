import { Power } from "lucide-react";
import { cn } from "@/lib/utils";

const plate =
  "relative h-[3.5rem] w-5 shrink-0 rounded-[0.35rem] bg-paper/[0.07] backdrop-blur-md [-webkit-tap-highlight-color:transparent] focus:outline-none sm:h-[6.5rem] sm:w-6 sm:rounded-[0.4rem]";

/* Верх кнопки ровно по верхней границе цифр: высота заголовка + отступ до счётчика */
const topOffset =
  "mt-[calc(clamp(1.38rem,4.255vw,2.3575rem)+0.75rem)] sm:mt-[calc(clamp(1.38rem,4.255vw,2.3575rem)+1.25rem)]";

type RadioPowerButtonProps = {
  enabled: boolean;
  onToggle: () => void;
  /** Ставить ли кнопку по верхней границе цифр отсчёта (для экрана без отсчёта — по центру). */
  withCounterOffset?: boolean;
};

/**
 * Кнопка питания радио: включённая — стеклянная колба с красным светом внутри,
 * выключенная — прежняя тёмная пластина с лампой.
 */
export const RadioPowerButton = ({
  enabled,
  onToggle,
  withCounterOffset = true,
}: RadioPowerButtonProps) => {
  if (enabled) {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={true}
        aria-label="Выключить радио"
        className={cn(
          "glass-power shrink-0 [-webkit-tap-highlight-color:transparent] focus:outline-none",
          withCounterOffset && topOffset,
        )}
      >
        <span aria-hidden="true" className="absolute -inset-x-1 -inset-y-2" />
        <Power strokeWidth={2.2} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={false}
      aria-label="Включить радио"
      className={cn(plate, "lamp-in [-webkit-tap-highlight-color:transparent] focus:outline-none", withCounterOffset && topOffset)}
    >
      <span aria-hidden="true" className="absolute -inset-x-1 -inset-y-2" />

      <span className="lamp-face lamp-face--power absolute inset-[3px] flex items-center justify-center rounded-[0.25rem] sm:inset-1 sm:rounded-[0.3rem]">
        <span aria-hidden="true" className="lamp-glow" />
        <span aria-hidden="true" className="lamp-core" />

        <Power
          className="lamp-icon relative h-2.5 w-2.5 text-paper/45 sm:h-3 sm:w-3"
          strokeWidth={1.9}
        />
      </span>
    </button>
  );
};
