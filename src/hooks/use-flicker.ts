import { useEffect, useRef } from "react";

type FlickerOptions = {
  /** Насколько сильно свет может просесть (доля яркости), случайно в этих пределах. */
  min?: number;
  max?: number;
  /** Пауза перед следующей просадкой, мс. */
  gapMin?: number;
  gapMax?: number;
  /** Мерцать ли вообще (например, только когда лампа горит). */
  enabled?: boolean;
};

/**
 * Живое мерцание света: время от времени яркость на миг проседает и возвращается.
 * Промежутки, глубина и число просадок подряд каждый раз случайные — не по синусоиде.
 */
export const useFlicker = <T extends HTMLElement>({
  min = 0.8,
  max = 0.94,
  gapMin = 1400,
  gapMax = 6200,
  enabled = true,
}: FlickerOptions = {}) => {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let timer: number | undefined;
    let animation: Animation | undefined;

    const flick = () => {
      // Свёрнутое приложение не тратит силы на мерцание
      if (document.hidden) {
        timer = window.setTimeout(flick, 2000);
        return;
      }

      const element = ref.current;

      if (element) {
        // От одной до двух просадок подряд, как будто напряжение дрогнуло
        const dips = 1 + Math.floor(Math.random() * 2);
        const frames: Keyframe[] = [{ opacity: 1 }];

        for (let i = 0; i < dips; i++) {
          frames.push({ opacity: min + Math.random() * (max - min) });
          frames.push({ opacity: i === dips - 1 ? 1 : 0.97 + Math.random() * 0.02 });
        }

        animation = element.animate(frames, {
          duration: 140 + dips * (60 + Math.random() * 110),
          easing: "ease-in-out",
        });
      }

      // Следующая просадка — через случайный промежуток, иногда почти сразу
      timer = window.setTimeout(flick, gapMin + Math.random() * (gapMax - gapMin));
    };

    timer = window.setTimeout(flick, gapMin * 0.5 + Math.random() * gapMax * 0.5);

    return () => {
      window.clearTimeout(timer);
      animation?.cancel();
    };
  }, [enabled, min, max, gapMin, gapMax]);

  return ref;
};
