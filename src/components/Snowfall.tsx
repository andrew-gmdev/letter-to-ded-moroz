import { memo, useMemo, type CSSProperties } from "react";

/** Сколько снежинок одновременно висит в воздухе. */
const FLAKES = 36;

/** Детерминированный генератор: снег не «пересобирается» при каждом рендере. */
const seededRandom = (seed: number) => {
  let value = seed % 2147483647;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
};

type Flake = {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
  blur: number;
};

/** Еле заметный медленный снег поверх фона. Снежинки не зависят от состояния приложения. */
export const Snowfall = memo(() => {
  const flakes = useMemo<Flake[]>(() => {
    const rand = seededRandom(20270101);

    return Array.from({ length: FLAKES }, (_, id) => {
      // depth: 0 — далёкая мелкая снежинка, 1 — близкая крупная
      const depth = rand();

      return {
        id,
        left: rand() * 100,
        size: 2 + depth * 4,
        duration: 30 + (1 - depth) * 22,
        delay: -rand() * 52,
        drift: (rand() - 0.5) * 150,
        opacity: 0.18 + depth * 0.34,
        blur: depth < 0.35 ? 1.3 : 0,
      };
    });
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="snowflake absolute top-0 rounded-full bg-paper"
          style={
            {
              left: `${flake.left}%`,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              filter: flake.blur ? `blur(${flake.blur}px)` : undefined,
              "--dur": `${flake.duration}s`,
              "--delay": `${flake.delay}s`,
              "--drift": `${flake.drift}px`,
              "--o": flake.opacity,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
});
