import { Power } from "lucide-react";
import { cn } from "@/lib/utils";

/* Верх кнопки ровно по верхней границе цифр: высота заголовка + отступ до счётчика */
const topOffset =
  "mt-[calc(clamp(1.38rem,4.255vw,2.3575rem)+0.75rem)] sm:mt-[calc(clamp(1.38rem,4.255vw,2.3575rem)+1.25rem)]";

type RadioPowerButtonProps = {
  enabled: boolean;
  onToggle: () => void;
  /** Ставить ли кнопку по верхней границе цифр отсчёта (для экрана без отсчёта — по центру). */
  withCounterOffset?: boolean;
};

/** Кнопка питания радио: стеклянная колба с красным светом внутри. */
export const RadioPowerButton = ({
  enabled,
  onToggle,
  withCounterOffset = true,
}: RadioPowerButtonProps) => (
  <button
    type="button"
    onClick={onToggle}
    aria-pressed={enabled}
    aria-label={enabled ? "Выключить радио" : "Включить радио"}
    className={cn(
      "glass-power lamp-in shrink-0",
      !enabled && "glass-power--off",
      withCounterOffset && topOffset,
    )}
  >
    {/* Невидимое поле вокруг: сама кнопка маленькая, а попасть по ней пальцем легко */}
    <span aria-hidden="true" className="absolute -inset-x-1 -inset-y-2" />
    <Power strokeWidth={2.2} />
  </button>
);
