import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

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
const SLIDE_MODULES = import.meta.glob<string>("../assets/new-year-*.{png,jpg,jpeg,webp}", {
  eager: true,
  query: "?url",
  import: "default",
});

const SLIDES = Object.entries(SLIDE_MODULES)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([path, src]) => ({
    src,
    alt: SLIDE_ALTS[path.split("/").pop() ?? ""] ?? "Новогодняя открытка",
  }));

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

/** Сколько открытка стоит на экране спокойно. */
const HOLD_MS = 22000;
/** Сколько новая открытка «втекает» мягким пятном. */
const REVEAL_MS = 4600;
/** «Наезд камеры» идёт на весь показ слайда, чтобы движение было заметным. */
const ZOOM_MS = 30000;

type Phase = "hold" | "reveal";

type IllustrationSlideshowProps = {
  className?: string;
};

/** Полноэкранные «обои»: слайдшоу с медленным зумом и сменой через акварельное пятно. */
export const IllustrationSlideshow = memo(({ className }: IllustrationSlideshowProps) => {
  const [deck, setDeck] = useState<Deck>(() => {
    const all = allSlideIndexes();
    const first = randomOf(all);

    return { current: first, pool: all.filter((i) => i !== first) };
  });
  const index = deck.current;
  const indexRef = useRef(index);
  indexRef.current = index;

  const [phase, setPhase] = useState<Phase>("hold");
  const [prev, setPrev] = useState<number | null>(null);
  const [spot, setSpot] = useState({ x: 50, y: 45, id: 0 });
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      const id = window.setInterval(() => setDeck(nextDeck), HOLD_MS);
      return () => window.clearInterval(id);
    }

    const id = window.setTimeout(
      () => {
        if (phase === "hold") {
          setPrev(indexRef.current);
          setDeck(nextDeck);
          // Пятно, через которое проступит новая открытка, каждый раз в новом месте
          setSpot({
            x: 18 + Math.random() * 64,
            y: 22 + Math.random() * 56,
            id: Date.now(),
          });
          setPhase("reveal");
        } else {
          setPrev(null);
          setPhase("hold");
        }
      },
      phase === "hold" ? HOLD_MS : REVEAL_MS,
    );

    return () => window.clearTimeout(id);
  }, [phase, reduceMotion]);

  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-ink", className)}>
      {SLIDES.map((slide, i) => {
        const isActive = i === index;
        const isPrev = i === prev && !isActive;
        const shown = isActive || isPrev;

        return (
          <div
            key={slide.src}
            aria-hidden={!isActive}
            className={cn(
              "absolute inset-0",
              isActive && "z-10",
              // Прежняя открытка остаётся под новой, пока та проступает сквозь мягкое пятно
              isActive && !reduceMotion && phase === "reveal" && "iris-reveal",
            )}
            style={
              {
                opacity: shown ? 1 : 0,
                visibility: reduceMotion || shown ? "visible" : "hidden",
                transition: reduceMotion ? `opacity ${REVEAL_MS}ms ease-in-out` : undefined,
                "--reveal-x": `${spot.x}%`,
                "--reveal-y": `${spot.y}%`,
                "--reveal-dur": `${REVEAL_MS}ms`,
              } as CSSProperties
            }
          >
            <img
              src={slide.src}
              alt={slide.alt}
              draggable={false}
              decoding="async"
              className={cn(
                "h-full w-full object-cover",
                !reduceMotion && shown && (i % 2 === 0 ? "kb-in" : "kb-out"),
                !reduceMotion && shown && "will-change-transform",
              )}
              style={{ "--kb-dur": `${ZOOM_MS}ms` } as CSSProperties}
            />
          </div>
        );
      })}
    </div>
  );
});
