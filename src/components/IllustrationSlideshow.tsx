import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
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

/** Сколько слайд стоит на экране (от смены до смены). */
const SLIDE_MS = 24000;
/** Длительность плавного растворения одного кадра в другой. */
const FADE_MS = 2600;
/** «Наезд камеры» длиннее цикла слайда, чтобы движение не обрывалось. */
const ZOOM_MS = 42000;
/** Короткая светлая вспышка в момент смены кадра. */
const VEIL_FADE_MS = 750;
const FLASH_MS = 1000;
/** Насколько светлеет кадр на пике вспышки. */
const FLASH_OPACITY = 0.72;

type IllustrationSlideshowProps = {
  className?: string;
};

/** Полноэкранные «обои»: слайдшоу с медленным зумом, плавным растворением кадров и лёгкой вспышкой. */
export const IllustrationSlideshow = ({ className }: IllustrationSlideshowProps) => {
  const [index, setIndex] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [flashToken, setFlashToken] = useState(0);
  const [flash, setFlash] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const indexRef = useRef(0);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  // Смена кадра: новый проявляется, предыдущий в это же время растворяется.
  useEffect(() => {
    const id = window.setInterval(() => {
      const current = indexRef.current;
      const next = (current + 1) % SLIDES.length;
      indexRef.current = next;
      setPrevious(current);
      setIndex(next);
      setFlashToken((token) => token + 1);
    }, SLIDE_MS);

    return () => window.clearInterval(id);
  }, []);

  // Уходящему кадру оставляем анимацию зума, пока он не растворится полностью.
  useEffect(() => {
    if (previous === null) return;
    const id = window.setTimeout(() => setPrevious(null), FADE_MS);
    return () => window.clearTimeout(id);
  }, [previous]);

  // Короткая вспышка в момент смены.
  useEffect(() => {
    if (flashToken === 0 || reduceMotion) return;
    setFlash(true);
    const id = window.setTimeout(() => setFlash(false), FLASH_MS);
    return () => window.clearTimeout(id);
  }, [flashToken, reduceMotion]);

  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-ink", className)}>
      {SLIDES.map((slide, i) => {
        const isActive = i === index;
        const isLeaving = i === previous;
        const isVisible = isActive || isLeaving;

        return (
          <div
            key={slide.src}
            aria-hidden={!isActive}
            className="absolute inset-0"
            style={{
              opacity: isActive ? 1 : 0,
              transition: `opacity ${FADE_MS}ms cubic-bezier(0.4, 0, 0.6, 1)`,
            }}
          >
            <img
              src={slide.src}
              alt={slide.alt}
              draggable={false}
              decoding="async"
              className={cn(
                "h-full w-full object-cover",
                !reduceMotion && isVisible && (i % 2 === 0 ? "kb-in" : "kb-out"),
              )}
              style={{ "--kb-dur": `${ZOOM_MS}ms` } as CSSProperties}
            />
          </div>
        );
      })}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-paper"
        style={{
          opacity: !reduceMotion && flash ? FLASH_OPACITY : 0,
          transition: reduceMotion ? undefined : `opacity ${VEIL_FADE_MS}ms ease-in-out`,
        }}
      />
    </div>
  );
};
