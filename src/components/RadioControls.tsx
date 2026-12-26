import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Power } from "lucide-react";
import { useFlicker } from "@/hooks/use-flicker";
import { cn } from "@/lib/utils";

/** Сколько ждать после начала вспышек, прежде чем погасить «прогрев» лампы. */
const WARM_TAIL_MS = 600;

/** Ритм вспышек прогрева: по нему же лампа «просыпается», когда радио выключено. */
const WARM_RHYTHM = [
  1, 0.1, 0.9, 0.06, 1, 0.22, 0.72, 0.08, 1, 0.35, 0.15, 0.9, 0.28, 0.9, 0.42, 1, 0.55, 0.9, 0.35, 0.12,
];

/** Пауза между тихими «пробуждениями» погасшей лампы. */
const IDLE_GAP_MIN_MS = 3200;
const IDLE_GAP_MAX_MS = 11000;

/** Задержка появления кнопки, когда она стоит рядом со счётчиком: ждём, пока проявятся все цифры. */
const COUNTER_LAMP_DELAY_MS = 2100;

const plate =
  "relative h-[3.5rem] w-5 shrink-0 rounded-[0.35rem] bg-paper/[0.07] backdrop-blur-md [-webkit-tap-highlight-color:transparent] focus:outline-none sm:h-[6.5rem] sm:w-6 sm:rounded-[0.4rem]";

/* Центр кнопки — на одной высоте с центром цифр:
   верх цифр (высота заголовка + отступ до счётчика) + половина строки цифр − половина высоты кнопки */
const centerOffset =
  "mt-[calc(clamp(1.38rem,4.255vw,2.3575rem)+0.75rem+clamp(1.0455rem,4.743vw,2.499rem)-1.75rem)] sm:mt-[calc(clamp(1.38rem,4.255vw,2.3575rem)+1.25rem+clamp(1.0455rem,4.743vw,2.499rem)-3.25rem)]";

const glassHighlight =
  "lamp-glass pointer-events-none absolute inset-0 rounded-[0.25rem] transition-opacity duration-[450ms] ease-out motion-reduce:transition-none sm:rounded-[0.3rem]";

type RadioPowerButtonProps = {
  enabled: boolean;
  onToggle: () => void;
  /** Ставить ли кнопку на высоту цифр отсчёта (для экрана без отсчёта — по центру). */
  withCounterOffset?: boolean;
};

/** Кнопка питания радио: узкая пластина с лампой во всю лицевую сторону. */
export const RadioPowerButton = ({
  enabled,
  onToggle,
  withCounterOffset = true,
}: RadioPowerButtonProps) => {
  // При запуске приложения лампа один раз «прогревается» красным и гаснет
  const [warming, setWarming] = useState(true);

  // Лампа изредка «дрожит»: яркость на миг проседает и возвращается
  const lampRef = useFlicker<HTMLSpanElement>({ min: 0.78, max: 0.93, gapMin: 1600, gapMax: 6800 });
  const glowRef = useRef<HTMLSpanElement | null>(null);

  const delayMs = withCounterOffset ? COUNTER_LAMP_DELAY_MS : 700;

  useEffect(() => {
    const id = window.setTimeout(() => setWarming(false), delayMs + WARM_TAIL_MS);
    return () => window.clearTimeout(id);
  }, [delayMs]);

  // Радио выключено — лампа изредка «просыпается»: серия неровных быстрых вспышек
  // вполнакала, как при прогреве, но тише и каждый раз в случайный момент
  useEffect(() => {
    if (enabled || warming) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let timer: number | undefined;
    let animation: Animation | undefined;

    const wake = () => {
      const glow = glowRef.current;

      if (glow && !document.hidden) {
        const from = Math.floor(Math.random() * 4);
        const count = 5 + Math.floor(Math.random() * 6);
        const power = 0.5 + Math.random() * 0.2;

        const frames: Keyframe[] = [{ opacity: 0 }];

        WARM_RHYTHM.slice(from, from + count).forEach((value) => {
          // Каждая вспышка в серии своей яркости: одна тусклее, другая ярче
          const jitter = 0.55 + Math.random() * 0.65;
          frames.push({ opacity: Number(Math.min(1, value * power * jitter).toFixed(2)) });
        });

        frames.push({ opacity: 0 });

        animation = glow.animate(frames, {
          duration: 70 + frames.length * (12 + Math.random() * 16),
          easing: "linear",
        });
      }

      timer = window.setTimeout(
        wake,
        IDLE_GAP_MIN_MS + Math.random() * (IDLE_GAP_MAX_MS - IDLE_GAP_MIN_MS),
      );
    };

    timer = window.setTimeout(wake, 800 + Math.random() * 2000);

    return () => {
      window.clearTimeout(timer);
      animation?.cancel();
    };
  }, [enabled, warming]);

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={enabled}
      aria-label={enabled ? "Выключить радио" : "Включить радио"}
      style={{ "--lamp-delay": `${delayMs}ms` } as CSSProperties}
      className={cn(plate, "lamp-in", withCounterOffset && centerOffset)}
    >
      {/* Невидимое поле вокруг пластины: сама лампа маленькая, а попасть по ней пальцем легко */}
      <span aria-hidden="true" className="absolute -inset-x-1 -inset-y-2" />

      <span
        ref={lampRef}
        className={cn(
          "lamp-face lamp-face--power absolute inset-[3px] flex items-center justify-center rounded-[0.25rem] sm:inset-1 sm:rounded-[0.3rem]",
          enabled || warming ? "lamp-face--on" : "",
          warming && "lamp-face--warm",
        )}
      >
        <span ref={glowRef} aria-hidden="true" className="lamp-glow" />
        <span aria-hidden="true" className="lamp-core" />
        <span
          aria-hidden="true"
          className={cn(glassHighlight, enabled ? "opacity-100" : "opacity-0")}
        />

        <Power
          className={cn(
            "lamp-icon relative h-2.5 w-2.5 transition-colors duration-300 sm:h-3 sm:w-3",
            enabled
              ? "text-[rgb(255_226_198)] drop-shadow-[0_1px_2px_rgb(92_12_4/0.75)]"
              : "text-paper/45",
          )}
          strokeWidth={1.9}
        />
      </span>
    </button>
  );
};
