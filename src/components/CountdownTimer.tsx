import { useEffect, useRef, useState } from "react";
import { RadioDial } from "@/components/RadioTuner";
import type { Countdown } from "@/hooks/use-countdown";
import { useFlicker } from "@/hooks/use-flicker";
import { cn } from "@/lib/utils";

const plural = (n: number, forms: readonly [string, string, string]) => {
  const mod100 = n % 100;
  const mod10 = n % 10;
  if (mod100 > 10 && mod100 < 20) return forms[2];
  if (mod10 === 1) return forms[0];
  if (mod10 > 1 && mod10 < 5) return forms[1];
  return forms[2];
};

const units = [
  { key: "days", forms: ["день", "дня", "дней"] },
  { key: "hours", forms: ["час", "часа", "часов"] },
  { key: "minutes", forms: ["минута", "минуты", "минут"] },
  { key: "seconds", forms: ["секунда", "секунды", "секунд"] },
] as const;

/** Позиции разделителей между группами цифр (в процентах ширины строки). */
const SEPARATORS = [25, 50, 75];

/** 18 положений стрелки на шкале — равномерно, с отступом от краёв. */
const STATION_COUNT = 18;
const STATION_POSITIONS = Array.from(
  { length: STATION_COUNT },
  (_, index) => 0.07 + (index * 0.86) / (STATION_COUNT - 1),
);

/** Сколько стрелка остаётся видна после последнего касания. */
const NEEDLE_VISIBLE_MS = 5000;

/** Сколько «искр» может гореть одновременно. */
const MAX_EMBERS = 90;

/** Цвета искр: белые — от цифр, золотые — от кругляшей. */
const EMBER_DIGIT = "#FFF4DE";
const EMBER_DOT = "#F0C878";

/** Случайная станция: не текущая и не соседняя, чтобы ход стрелки не угадывался. */
const pickStation = (current: number) => {
  const all = STATION_POSITIONS.map((_, index) => index);
  const far = all.filter((index) => Math.abs(index - current) > 1);
  const pool = far.length > 0 ? far : all.filter((index) => index !== current);

  return pool[Math.floor(Math.random() * pool.length)];
};

const Digits = ({ value }: { value: number }) => (
  <span className="inline-flex justify-center" aria-hidden="true">
    {value
      .toString()
      .padStart(2, "0")
      .split("")
      .map((digit, i) => (
        <span key={i} className="inline-flex min-w-[0.58em] justify-center">
          {digit}
        </span>
      ))}
  </span>
);

type CountdownTimerProps = {
  countdown: Countdown;
  /** Включено ли радио: экран с цифрами загорается янтарным. */
  enabled: boolean;
  /** Запуск звука переключения станции (если радио включено). */
  onSwitch: (travelMs: number) => void;
};

export const CountdownTimer = ({ countdown, enabled, onSwitch }: CountdownTimerProps) => {
  const [station, setStation] = useState(STATION_POSITIONS.length - 1);
  const [travelMs, setTravelMs] = useState(1100);
  const [tuned, setTuned] = useState(false);
  const [warming, setWarming] = useState(false);
  const hideTimer = useRef<number | undefined>(undefined);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const needleRef = useRef<HTMLSpanElement | null>(null);
  const layerRef = useRef<HTMLSpanElement | null>(null);
  const sparkRaf = useRef<number | undefined>(undefined);
  const insideRef = useRef(new Map<HTMLElement, boolean>());

  // Экран приёмника изредка «дрожит»: свечение на миг проседает и возвращается
  const screenRef = useFlicker<HTMLSpanElement>({
    min: 0.74,
    max: 0.92,
    gapMin: 1200,
    gapMax: 5600,
    enabled,
  });

  useEffect(
    () => () => {
      window.clearTimeout(hideTimer.current);
      window.cancelAnimationFrame(sparkRaf.current ?? 0);
    },
    [],
  );

  /** Искра от цифры или кругляша: вспыхивает в нём, замирает и медленно тает. */
  const spawnEmber = (rect: DOMRect, layerRect: DOMRect, kind: "digit" | "dot") => {
    const layer = layerRef.current;
    if (!layer || layer.childElementCount >= MAX_EMBERS) return;

    const ember = document.createElement("span");
    ember.className = "spark-ember";
    // Цвет искры — как у её источника: белые от цифр, золотые от кругляшей
    ember.style.setProperty("--ember", kind === "dot" ? EMBER_DOT : EMBER_DIGIT);
    ember.style.width = `${2.5 + Math.random() * 2.5}px`;
    ember.style.height = `${2.5 + Math.random() * 2.5}px`;
    ember.style.left = `${rect.left - layerRect.left + (0.15 + Math.random() * 0.7) * rect.width}px`;
    ember.style.top = `${rect.top - layerRect.top + (0.15 + Math.random() * 0.7) * rect.height}px`;
    layer.appendChild(ember);

    // Искра не летит, а вспыхивает на месте (как чиркнуть кремнием) и медленно тает
    const dx = (Math.random() - 0.5) * 22;
    const dy = (Math.random() - 0.5) * 20 - 4;

    const animation = ember.animate(
      [
        {
          transform: "translate(0px, 0px) scale(0.6)",
          opacity: 0,
          easing: "ease-out",
        },
        {
          transform: `translate(${dx * 0.3}px, ${dy * 0.3}px) scale(1.1)`,
          opacity: 1,
          offset: 0.1,
          easing: "cubic-bezier(0.2, 0.65, 0.3, 1)",
        },
        {
          transform: `translate(${dx}px, ${dy}px) scale(0.45)`,
          opacity: 0,
        },
      ],
      { duration: 2300 + Math.random() * 1100, fill: "forwards" },
    );

    animation.onfinish = () => ember.remove();
    animation.oncancel = () => ember.remove();
  };

  /** Пока стрелка едет: подсвечиваем цифры и кругляши и сыплем искры. */
  const startSparkles = (duration: number) => {
    window.cancelAnimationFrame(sparkRaf.current ?? 0);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const startedAt = performance.now();
    const layer = layerRef.current;
    const cells = Array.from(
      buttonRef.current?.querySelectorAll<HTMLElement>("[data-spark]") ?? [],
    );

    if (!layer || cells.length === 0) return;

    // Геометрия символов и слоя не меняется во время хода — меряем один раз,
    // чтобы не читать раскладку в каждом кадре
    const layerRect = layer.getBoundingClientRect();
    const tracked = cells.map((cell) => {
      const rect = cell.getBoundingClientRect();

      return {
        cell,
        rect,
        centerX: rect.left + rect.width / 2,
        radius: Math.max(rect.width * 0.6, 46),
        kind: cell.dataset.sparkKind === "dot" ? ("dot" as const) : ("digit" as const),
        lastSpark: 1,
      };
    });

    const clearSparks = () => {
      tracked.forEach(({ cell }) => cell.style.setProperty("--spark", "0"));
    };

    const tick = (now: number) => {
      const needle = needleRef.current;

      if (needle) {
        const needleRect = needle.getBoundingClientRect();
        const needleX = needleRect.left + needleRect.width / 2;

        tracked.forEach((info) => {
          const distance = Math.abs(needleX - info.centerX);
          const spark = Math.max(0, 1 - distance / info.radius);

          // Пишем переменную, только когда значение реально изменилось
          if (Math.abs(spark - info.lastSpark) > 0.01) {
            info.cell.style.setProperty("--spark", spark.toFixed(3));
            info.lastSpark = spark;
          }

          // Короткий удар: искры высекаются только в момент, когда стрелка входит
          // в символ, — пока она едет по нему, новых искр нет
          const crossed = needleX > info.rect.left - 4 && needleX < info.rect.right + 4;
          const wasInside = insideRef.current.get(info.cell) ?? false;

          if (crossed !== wasInside) {
            insideRef.current.set(info.cell, crossed);

            if (crossed) {
              const burst = info.kind === "dot" ? 3 : 5 + Math.floor(Math.random() * 3);
              for (let i = 0; i < burst; i++) {
                spawnEmber(info.rect, layerRect, info.kind);
              }
            }
          }
        });
      }

      if (now - startedAt < duration + 450) {
        sparkRaf.current = window.requestAnimationFrame(tick);
      } else {
        clearSparks();
        sparkRaf.current = undefined;
      }
    };

    sparkRaf.current = window.requestAnimationFrame(tick);
  };

  const handleTune = () => {
    const nextStation = pickStation(station);
    const nextTravelMs = 900 + Math.round(Math.random() * 700);

    setStation(nextStation);
    setTravelMs(nextTravelMs);
    setTuned(true);
    // Шум настройки — под время хода стрелки, затем эфир: песня со случайного места
    onSwitch(nextTravelMs);
    // Событие для будущих звуковых слоёв
    window.dispatchEvent(new CustomEvent("radio:tune", { detail: { station: nextStation } }));
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setTuned(false), NEEDLE_VISIBLE_MS);
    startSparkles(nextTravelMs);

    return nextTravelMs;
  };

  // Включение радио: экран мерцает и разгорается янтарным одновременно
  // со звуком настройки и ходом стрелки; когда стрелка встала — экран уже горит
  useEffect(() => {
    if (!enabled) {
      setWarming(false);
      setTuned(false);
      window.clearTimeout(hideTimer.current);
      return;
    }

    const travel = handleTune();
    setWarming(true);

    const timer = window.setTimeout(() => setWarming(false), travel);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  return (
    <section className="flex min-w-0 w-full max-w-3xl flex-1 flex-col items-center gap-3 font-counter opacity-90 sm:gap-5">
      <div className="rise flex justify-center" style={{ animationDelay: "900ms" }}>
        <h2 className="text-glow origin-center scale-x-[0.88] whitespace-nowrap text-[clamp(1rem,3.4vw,1.9rem)] font-normal uppercase leading-[1.15] tracking-[0.22em] text-gold-soft">
          До Нового года осталось
        </h2>
      </div>

      {/* Тап по области счётчика «крутит ручку настройки» */}
      <button
        ref={buttonRef}
        type="button"
        onClick={handleTune}
        aria-label="Переключить радиостанцию"
        className="relative block w-full cursor-pointer select-none rounded-2xl [-webkit-tap-highlight-color:transparent] focus:outline-none"
      >
        <RadioDial
          active={tuned}
          position={STATION_POSITIONS[station]}
          travelMs={travelMs}
          needleRef={needleRef}
        />

        {/* Экран приёмника: янтарное свечение области с цифрами */}
        <span
          aria-hidden="true"
          style={{ animationDuration: `${travelMs}ms` }}
          className={cn(
            "pointer-events-none absolute -bottom-3 -left-4 -right-1 -top-4 z-0 rounded-[1.2rem] transition-opacity ease-out motion-reduce:transition-none",
            // Пока стрелка видна — экран горит в полную силу, с её уходом почти гаснет
            enabled ? (tuned ? "opacity-100 duration-700" : "opacity-35 duration-[1400ms]") : "opacity-0 duration-700",
            warming && "screen-warm",
          )}
        >
          <span ref={screenRef} className="screen-panel absolute inset-0 rounded-[1.2rem]" />
        </span>

        <span className="relative z-10 block w-full">
          <span className="relative grid w-full grid-cols-4">
            {units.map((unit, index) => {
              const value = countdown[unit.key];
              const label = plural(value, unit.forms);

              return (
                <span
                  key={unit.key}
                  className="rise flex justify-center"
                  style={{ animationDelay: `${1000 + index * 90}ms` }}
                >
                  <span className="sr-only">
                    {value} {label}
                  </span>
                  <span
                    data-spark
                    data-spark-kind="digit"
                    className="dial-digit block origin-center scale-x-[0.84] text-[clamp(2.05rem,9.3vw,4.9rem)] font-light leading-[1.02] tabular-nums"
                  >
                    <Digits value={value} />
                  </span>
                </span>
              );
            })}

            {SEPARATORS.map((position) => (
              <span
                key={position}
                data-spark
                data-spark-kind="dot"
                aria-hidden="true"
                className="dial-dot absolute top-1/2 h-[0.42rem] w-[0.42rem] -translate-x-1/2 -translate-y-1/2 rounded-full sm:h-[0.6rem] sm:w-[0.6rem]"
                style={{ left: `${position}%` }}
              />
            ))}
          </span>

          <span className="mt-2 grid w-full grid-cols-4 sm:mt-3">
            {units.map((unit, index) => (
              <span
                key={unit.key}
                className="rise flex justify-center"
                style={{ animationDelay: `${1040 + index * 90}ms` }}
              >
                <span
                  aria-hidden="true"
                  className="text-glow block origin-center scale-x-[0.82] text-center text-[0.72rem] font-normal leading-none tracking-[0.06em] text-gold-soft sm:text-[1.1rem] sm:tracking-[0.12em]"
                >
                  {plural(countdown[unit.key], unit.forms)}
                </span>
              </span>
            ))}
          </span>
        </span>

        {/* Слой искр поверх счётчика */}
        <span
          ref={layerRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 block"
        />
      </button>
    </section>
  );
};
