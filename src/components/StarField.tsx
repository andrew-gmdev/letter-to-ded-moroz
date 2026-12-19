import { useMemo } from "react";

const seededRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
};

type Star = {
  left: number;
  top: number;
  size: number;
  opacity: number;
  duration: number;
  delay: number;
};

type Speck = {
  left: number;
  size: number;
  opacity: number;
  duration: number;
  delay: number;
  drift: number;
};

/** Едва заметные звёзды и редкие снежинки на фоне. */
export const StarField = () => {
  const { stars, specks } = useMemo(() => {
    const rnd = seededRandom(20270101);

    const stars: Star[] = Array.from({ length: 80 }, () => ({
      left: rnd() * 100,
      top: rnd() * 100,
      size: 1 + rnd() * 1.3,
      opacity: 0.18 + rnd() * 0.55,
      duration: 3.5 + rnd() * 5.5,
      delay: -rnd() * 8,
    }));

    const specks: Speck[] = Array.from({ length: 16 }, () => ({
      left: rnd() * 100,
      size: 2 + rnd() * 3,
      opacity: 0.12 + rnd() * 0.26,
      duration: 20 + rnd() * 22,
      delay: -rnd() * 30,
      drift: (rnd() - 0.5) * 120,
    }));

    return { stars, specks };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {stars.map((star, i) => (
        <span
          key={`star-${i}`}
          className="animate-twinkle absolute rounded-full bg-white"
          style={{
            left: `${star.left}%`,
            top: `${star.top}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            ["--o" as string]: star.opacity,
            ["--dur" as string]: `${star.duration}s`,
            ["--delay" as string]: `${star.delay}s`,
          }}
        />
      ))}

      {specks.map((speck, i) => (
        <span
          key={`speck-${i}`}
          className="animate-snow absolute -top-[10%] rounded-full bg-[#cfe6ff]"
          style={{
            left: `${speck.left}%`,
            width: `${speck.size}px`,
            height: `${speck.size}px`,
            ["--o" as string]: speck.opacity,
            ["--dur" as string]: `${speck.duration}s`,
            ["--delay" as string]: `${speck.delay}s`,
            ["--drift" as string]: `${speck.drift}px`,
          }}
        />
      ))}
    </div>
  );
};
