import { useEffect, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import frostGlass from "@/assets/frost-glass.jpg";
import illustrationOne from "@/assets/new-year-1.png";
import illustrationTwo from "@/assets/new-year-2.png";
import illustrationThree from "@/assets/new-year-3.png";
import illustrationFour from "@/assets/new-year-4.png";
import illustrationFive from "@/assets/new-year-5.png";
import illustrationSix from "@/assets/new-year-6.png";
import illustrationSeven from "@/assets/new-year-7.png";
import illustrationEight from "@/assets/new-year-8.png";

const SLIDES = [
  { src: illustrationOne, alt: "Новогодняя иллюстрация в стиле советской открытки" },
  { src: illustrationTwo, alt: "Зимняя иллюстрация в стиле советской открытки" },
  { src: illustrationThree, alt: "Зайцы лепят снеговика в заснеженном лесу" },
  { src: illustrationFour, alt: "Сова и белка с гроздьями рябины на зимней ветке" },
  { src: illustrationFive, alt: "Медвежонок, зайчик, лиса и ёжик водят хоровод у новогодней ёлки" },
  { src: illustrationSix, alt: "Снеговик-почтальон на лыжах с сумкой писем и птицами" },
  { src: illustrationSeven, alt: "Снегурочка в расписной шубе с корзиной орехов среди зверей и снегирей" },
  { src: illustrationEight, alt: "Дед Мороз и Снегурочка с подарками у ёлки в окружении лесных зверей" },
];

/** Сколько слайд стоит на экране без движения вуали. */
const HOLD_MS = 22000;
/** Длительность одного «выцветания» вуали (в белый и обратно). */
const FADE_MS = 1800;
/** Сколько морозный узор держится на экране в полную силу. */
const FROST_HOLD_MS = 550;
/** «Наезд камеры» длиннее цикла слайда, чтобы движение не обрывалось. */
const ZOOM_MS = 42000;
/** Разгон к белому: кадр долго остаётся видимым и гаснет в последний момент. */
const VEIL_IN = "cubic-bezier(0.6, 0, 0.9, 0.5)";
/** Возврат из белого: снова быстро открывает кадр и мягко дотягивает. */
const VEIL_OUT = "cubic-bezier(0.1, 0.5, 0.4, 1)";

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
export const IllustrationSlideshow = ({ className }: IllustrationSlideshowProps) => {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("hold");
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
      const id = window.setInterval(
        () => setIndex((current) => (current + 1) % SLIDES.length),
        HOLD_MS,
      );
      return () => window.clearInterval(id);
    }

    const id = window.setTimeout(
      () => {
        if (phase === "hold") {
          // Кадр уходит в белый...
          setPhase("cover");
        } else {
          // ...под морозным стеклом подменяем слайд и выбираем новый ракурс подложки.
          setIndex((current) => (current + 1) % SLIDES.length);
          setFrostView(randomFrostView());
          setPhase("hold");
        }
      },
      phase === "hold" ? HOLD_MS : FADE_MS + FROST_HOLD_MS,
    );

    return () => window.clearTimeout(id);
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
              )}
              style={{ "--kb-dur": `${ZOOM_MS}ms` } as CSSProperties}
            />
          </div>
        );
      })}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-paper"
        style={{
          opacity: !reduceMotion && phase === "cover" ? 1 : 0,
          transition: reduceMotion
            ? undefined
            : `opacity ${FADE_MS}ms ${phase === "cover" ? VEIL_IN : VEIL_OUT}`,
        }}
      >
        {/* Фотография мороза на стекле: приглушённые цвета */}
        <img
          src={frostGlass}
          alt=""
          draggable={false}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover [filter:saturate(0.45)_contrast(0.95)_brightness(1.03)]"
          style={{
            transform: `translate(${frostView.x}%, ${frostView.y}%) rotate(${
              frostView.rotate * (frostView.flip ? -1 : 1)
            }deg) scale(${frostView.zoom * (frostView.flip ? -1 : 1)}, ${frostView.zoom})`,
          }}
        />

        {/* Тёплая бумажная дымка: мягко связывает стекло с палитрой */}
        <div className="absolute inset-0 bg-paper/35" />
      </div>
    </div>
  );
};
