import { useEffect, useRef, useState, type CSSProperties } from "react";
import { RadioDial } from "@/components/RadioTuner";
import { cn } from "@/lib/utils";
import type { Countdown } from "@/hooks/use-countdown";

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

/** Города на шкале приёмника — 18 «станций», как на старых радиоприёмниках. */
const CITY_NAMES = [
  "Москва",
  "Прага",
  "Ленинград",
  "Люксембург",
  "Киев",
  "Париж",
  "Таллин",
  "Варшава",
  "Свердловск",
  "Вена",
  "Рига",
  "Лондон",
  "Ташкент",
  "Токио",
  "Новосибирск",
  "Каир",
  "Владивосток",
  "Гавана",
];

/** Положения стрелки: города равномерно распределены по шкале с отступом от краёв. */
const STATIONS = CITY_NAMES.map((city, index) => ({
  city,
  position: 0.07 + (index * 0.86) / (CITY_NAMES.length - 1),
}));

/** Сколько стрелка остаётся видна после последнего касания. */
const NEEDLE_VISIBLE_MS = 5000;

/** Сколько «искр» может гореть одновременно. */
const MAX_EMBERS = 90;

/** Сколько миллисекунд держится одна пара цветов, пока не начнёт переливаться в следующую. */
const PALETTE_HOLD_MS = 9000;

/**
 * Пары цветов «цифры + кругляши» — как в фейерверке: разные, но совместимые
 * (тёплое к холодному, дополнительным оттенкам).
 */
const PALETTES = [
  { digit: "#FFF4DE", dot: "#F0C878" }, // тёплый белый + золото
  { digit: "#C3EAFF", dot: "#FFC16B" }, // ледяной голубой + янтарь
  { digit: "#C8F7E4", dot: "#FF9FAE" }, // мятный + коралл
  { digit: "#E6D5FF", dot: "#FFE07A" }, // лаванда + лимон
  { digit: "#FFD0E4", dot: "#A8ECFF" }, // розовый + голубой
];

/** Случайная станция: не текущая и не соседняя, чтобы ход стрелки не угадывался. */
const pickStation = (current: number) => {
  const all = STATIONS.map((_, index) => index);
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

export const CountdownTimer = ({ countdown }: { countdown: Countdown }) => {
  const [station, setStation] = useState(STATIONS.length - 1);
  const [travelMs, setTravelMs] = useState(1100);
  const [tuned, setTuned] = useState(false);
  const [paletteIndex, setPaletteIndex] = useState(0);
  const hideTimer = useRef<number | undefined>(undefined);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const needleRef = useRef<HTMLSpanElement | null>(null);
  const layerRef = useRef<HTMLSpanElement | null>(null);
  const sparkRaf = useRef<number | undefined>(undefined);
  const lastEmit = useRef(new Map<HTMLElement, number>());
  const paletteRef = useRef(PALETTES[0]);

  useEffect(() => {
    paletteRef.current = PALETTES[paletteIndex];
  }, [paletteIndex]);

  // Медленный «перелив»: пары цветов сменяют друг друга
  useEffect(() => {
    const id = window.setInterval(
      () => setPaletteIndex((current) => (current + 1) % PALETTES.length),
      PALETTE_HOLD_MS,
    );
    return () => window.clearInterval(id);
  }, []);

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
    // Цвет искры — ровно тот, что сейчас у её источника
    ember.style.setProperty(
      "--ember",
      kind === "dot" ? paletteRef.current.dot : paletteRef.current.digit,
    );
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
    lastEmit.current.clear();

    const tick = (now: number) => {
      const needle = needleRef.current;
      const cells = Array.from(
        buttonRef.current?.querySelectorAll<HTMLElement>("[data-spark]") ?? [],
      );
      const layer = layerRef.current;

      if (needle && layer && cells.length > 0) {
        const needleRect = needle.getBoundingClientRect();
        const needleX = needleRect.left + needleRect.width / 2;
        const layerRect = layer.getBoundingClientRect();

        cells.forEach((cell) => {
          const rect = cell.getBoundingClientRect();
          const centerX = rect.left + rect.width / 2;
          const radius = Math.max(rect.width * 0.6, 46);
          const distance = Math.abs(needleX - centerX);
          const spark = Math.max(0, 1 - distance / radius);

          cell.style.setProperty("--spark", spark.toFixed(3));

          // Искры идут только от того элемента, который стрелка пересекает сейчас
          const kind = cell.dataset.sparkKind === "dot" ? "dot" : "digit";
          const crossed = needleX > rect.left - 4 && needleX < rect.right + 4;
          if (crossed) {
            const last = lastEmit.current.get(cell) ?? 0;
            const gap = kind === "dot" ? 20 + Math.random() * 22 : 65 + Math.random() * 65;

            if (now - last > gap) {
              lastEmit.current.set(cell, now);
              spawnEmber(rect, layerRect, kind);
              // Кругляши искрят щедрее: иногда сразу две искры
              if (kind === "dot" && Math.random() < 0.55) {
                spawnEmber(rect, layerRect, kind);
              }
            }
          }
        });
      }

      if (now - startedAt < duration + 450) {
        sparkRaf.current = window.requestAnimationFrame(tick);
      } else {
        cells.forEach((cell) => cell.style.setProperty("--spark", "0"));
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
    // Задел под звук: будущий аудио-слой может слушать это событие.
    window.dispatchEvent(new CustomEvent("radio:tune", { detail: { station: nextStation } }));
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setTuned(false), NEEDLE_VISIBLE_MS);
    startSparkles(nextTravelMs);
  };

  const palette = PALETTES[paletteIndex];

  return (
    <section
      className="flex w-full max-w-2xl flex-col items-center gap-3 font-counter opacity-90 sm:gap-5"
      style={{ "--digit": palette.digit, "--dot": palette.dot } as CSSProperties}
    >
      <div className="rise flex justify-center" style={{ animationDelay: "80ms" }}>
        <h2 className="text-glow origin-center scale-x-[0.82] text-[clamp(1.2rem,3.7vw,2.05rem)] font-normal uppercase leading-[1.15] tracking-[0.2em] text-gold-soft">
          Обратный отсчёт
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
          position={STATIONS[station].position}
          travelMs={travelMs}
          needleRef={needleRef}
        />

        <span className="relative z-10 block w-full">
          <span className="relative grid w-full grid-cols-4">
            {units.map((unit, index) => {
              const value = countdown[unit.key];
              const label = plural(value, unit.forms);

              return (
                <span
                  key={unit.key}
                  className="rise flex justify-center"
                  style={{ animationDelay: `${180 + index * 90}ms` }}
                >
                  <span className="sr-only">
                    {value} {label}
                  </span>
                  <span
                    data-spark
                    data-spark-kind="digit"
                    className="dial-digit block origin-center scale-x-[0.82] text-[clamp(2.2rem,9.2vw,4.3rem)] font-light leading-[1.02] tabular-nums"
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
                style={{ animationDelay: `${220 + index * 90}ms` }}
              >
                <span
                  aria-hidden="true"
                  className="text-glow block origin-center scale-x-[0.82] text-center text-[0.9rem] font-normal leading-none tracking-[0.12em] text-gold-soft sm:text-[1.1rem]"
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

      {/* Город «пойманной» станции — как подпись под шкалой старого приёмника */}
      <span
        aria-live="polite"
        className={cn(
          "dial-city font-counter text-[clamp(0.85rem,2.6vw,1.15rem)] uppercase leading-none tracking-[0.34em]",
          tuned && "dial-city--visible",
        )}
      >
        {STATIONS[station].city}
      </span>
    </section>
  );
};
