import { memo, useEffect, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import frostGlassFirst from "@/assets/frost/frost-glass.jpg";
import frostGlassSecond from "@/assets/frost/frost-glass-2.jpg";
import frostGlassThird from "@/assets/frost/frost-glass-3.jpg";
/** Подписи к знакомым открыткам; новые файлы из папки подхватываются сами. */
const SLIDE_ALTS: Record<string, string> = {
  "new-year-1.png": "Новогодняя иллюстрация в стиле советской открытки",
  "new-year-2.png": "Лиса тянется к кормушке со снегирями, рядом горит фонарь",
  "new-year-3.png": "Зайцы лепят снеговика в заснеженном лесу",
  "new-year-4.png": "Сова и белка с гроздьями рябины на зимней ветке",
  "new-year-5.png": "Медвежонок, зайчик, лиса и ёжик водят хоровод у новогодней ёлки",
  "new-year-6.png": "Снеговик-почтальон на лыжах с сумкой писем и птицами",
  "new-year-7.png": "Снегурочка в расписной шубе с корзиной орехов среди зверей и снегирей",
  "new-year-8.png": "Дед Мороз и Снегурочка с подарками у ёлки в окружении лесных зверей",
};

/** Все открытки из папки: новый файл new-year-13.png попадёт в слайдшоу сам. */
const SLIDE_MODULES = import.meta.glob<string>("../assets/cards/*.{png,jpg,jpeg,webp}", {
  eager: true,
  query: "?url",
  import: "default",
});

/** Первая открытка — та же картинка, что на экране запуска: старт идёт без подмены кадра. */
const LAUNCH_SLIDE = {
  src: "/launch.jpg",
  alt: "Заяц поёт в микрофон, медвежонок играет на гитаре у новогодней ёлки",
};

const SLIDES = [
  LAUNCH_SLIDE,
  ...Object.entries(SLIDE_MODULES)
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([path, src]) => ({
      src,
      alt: SLIDE_ALTS[path.split("/").pop() ?? ""] ?? "Новогодняя открытка",
    })),
];

type Deck = {
  /** Номер открытки на экране. */
  current: number;
  /** Открытки, которые ещё не показывали в этом круге. */
  pool: number[];
};

const allSlideIndexes = () => SLIDES.map((_, i) => i);

const randomOf = (list: number[]) => list[Math.floor(Math.random() * list.length)];

/**
 * Случайная следующая открытка: из ещё не показанных в этом круге,
 * причём соседние по номеру не выпадают друг за другом.
 */
const nextDeck = ({ current, pool }: Deck): Deck => {
  let available = pool;

  if (available.length === 0) {
    available = allSlideIndexes().filter((i) => i !== current);
  }

  if (available.length === 0) return { current, pool: [] };

  const far = available.filter((i) => Math.abs(i - current) > 1);
  const choices = far.length > 0 ? far : available;
  const next = randomOf(choices);

  return { current: next, pool: available.filter((i) => i !== next) };
};

/** Сколько слайд стоит на экране без движения вуали. */
const HOLD_MS = 22000;
/** Длительность ухода кадра под морозное стекло (и плавной смены без анимаций). */
const FADE_MS = 2800;
/** Проявление новой открытки — медленнее: морозный узор тает не сразу. */
const REVEAL_MS = 4600;
/** «Наезд камеры» идёт на весь показ слайда, чтобы движение было заметным. */
const ZOOM_MS = 30000;
/** Разгон к стеклу: кадр долго остаётся видимым, а к подложке выходит в последний момент. */
const VEIL_IN = "cubic-bezier(0.55, 0, 0.9, 0.65)";
/** Возврат из стекла: новая открытка проступает плавно, без рывка, а узор тает следом. */
const VEIL_OUT = "cubic-bezier(0.32, 0.1, 0.42, 1)";

/** Подложки-«стёкла»: каждый переход показывает другое. */
const FROST_BACKINGS = [frostGlassFirst, frostGlassSecond, frostGlassThird];

type Phase = "hold" | "cover";

/** Как показано морозное стекло: каждый переход — чуть другой ракурс. */
type FrostView = {
  flip: boolean;
  zoom: number;
  x: number;
  y: number;
  rotate: number;
};

const randomFrostView = (): FrostView => ({
  flip: Math.random() < 0.5,
  zoom: 1.06 + Math.random() * 0.18,
  x: (Math.random() - 0.5) * 14,
  y: (Math.random() - 0.5) * 10,
  rotate: (Math.random() - 0.5) * 8,
});

type IllustrationSlideshowProps = {
  className?: string;
};

/** Полноэкранные «обои»: слайдшоу с медленным зумом и сменой через морозное стекло. */
export const IllustrationSlideshow = memo(({ className }: IllustrationSlideshowProps) => {
  // Первым показываем кадр с экрана запуска, дальше — случайные открытки
  const [deck, setDeck] = useState<Deck>(() => ({
    current: 0,
    pool: allSlideIndexes().filter((i) => i !== 0),
  }));
  const index = deck.current;
  const [phase, setPhase] = useState<Phase>("hold");
  const [frostBacking, setFrostBacking] = useState(0);
  const [frostView, setFrostView] = useState<FrostView>({
    flip: false,
    zoom: 1.08,
    x: 0,
    y: 0,
    rotate: 0,
  });
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduceMotion(query.matches);
      if (query.matches) setPhase("hold");
    };
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      const id = window.setInterval(() => setDeck(nextDeck), HOLD_MS);
      return () => window.clearInterval(id);
    }

    const duration = phase === "hold" ? HOLD_MS : FADE_MS;
    let remaining = duration;
    let startedAt = performance.now();
    let id: number | undefined;

    const tick = () => {
      if (phase === "hold") {
        // Заранее выбираем новое стекло и ракурс: пока вуаль ещё прозрачна,
        // подмена не видна и не даёт рывка в момент появления текстуры.
        setFrostBacking((current) => {
          const shift = 1 + Math.floor(Math.random() * (FROST_BACKINGS.length - 1));
          return (current + shift) % FROST_BACKINGS.length;
        });
        setFrostView(randomFrostView());
        setPhase("cover");
      } else {
        // Под морозным стеклом подменяем слайд и медленно проявляем новый кадр.
        setDeck(nextDeck);
        setPhase("hold");
      }
    };

    const run = () => {
      startedAt = performance.now();
      id = window.setTimeout(tick, remaining);
    };

    // Свёрнутое приложение не листает открытки: остаток паузы дожидается возвращения
    const onVisibility = () => {
      if (document.hidden) {
        window.clearTimeout(id);
        remaining = Math.max(0, remaining - (performance.now() - startedAt));
      } else {
        run();
      }
    };

    if (!document.hidden) run();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearTimeout(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [phase, reduceMotion]);

  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-ink", className)}>
      {SLIDES.map((slide, i) => {
        const isActive = i === index;

        return (
          <div
            key={slide.src}
            aria-hidden={!isActive}
            className="absolute inset-0"
            style={{
              opacity: isActive ? 1 : 0,
              // Спрятанные кадры не участвуют в отрисовке: их не нужно держать на экране
              visibility: reduceMotion || isActive ? "visible" : "hidden",
              transition: reduceMotion ? `opacity ${FADE_MS}ms ease-in-out` : undefined,
            }}
          >
            <img
              src={slide.src}
              alt={slide.alt}
              draggable={false}
              decoding="async"
              className={cn(
                "h-full w-full object-cover",
                !reduceMotion && isActive && (i % 2 === 0 ? "kb-in" : "kb-out"),
                !reduceMotion && isActive && "will-change-transform",
              )}
              style={{ "--kb-dur": `${ZOOM_MS}ms` } as CSSProperties}
            />
          </div>
        );
      })}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-paper will-change-[opacity]"
        style={{
          opacity: !reduceMotion && phase === "cover" ? 1 : 0,
          transition: reduceMotion
            ? undefined
            : `opacity ${phase === "cover" ? FADE_MS : REVEAL_MS}ms ${
                phase === "cover" ? VEIL_IN : VEIL_OUT
              }`,
        }}
      >
        {/* Фотографии мороза на стекле: едва заметная текстура на бумаге */}
        {FROST_BACKINGS.map((backing, i) => {
          const isShown = i === frostBacking;

          return (
            <img
              key={backing}
              src={backing}
              alt=""
              draggable={false}
              decoding="async"
              className={cn(
                "absolute inset-0 h-full w-full object-cover",
                isShown ? "opacity-45" : "opacity-0",
              )}
              style={{
                transform: `translate(${frostView.x}%, ${frostView.y}%) rotate(${
                  frostView.rotate * (frostView.flip ? -1 : 1)
                }deg) scale(${frostView.zoom * (frostView.flip ? -1 : 1)}, ${frostView.zoom})`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
});
