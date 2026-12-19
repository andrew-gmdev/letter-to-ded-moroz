import { memo, useMemo, type CSSProperties } from "react";

/** Сколько залпов и искр в каждом. */
const BURSTS = 14;
const SPARKS = 18;

const HUES = [36, 46, 10, 350, 52, 28];

type Spark = {
  id: number;
  dx: number;
  dy: number;
  size: number;
  delay: number;
  duration: number;
  color: string;
};

type Burst = {
  id: number;
  left: number;
  top: number;
  delay: number;
  color: string;
  sparks: Spark[];
};

const buildBursts = (): Burst[] =>
  Array.from({ length: BURSTS }, (_, id) => {
    const hue = HUES[Math.floor(Math.random() * HUES.length)];
    // чаще взлетают в верхней половине неба, но не строго по центру
    const left = 10 + Math.random() * 80;
    const top = 8 + Math.random() * 46;
    const delay = Math.round((id / BURSTS) * 12000 + Math.random() * 900);

    const sparks: Spark[] = Array.from({ length: SPARKS }, (_, index) => {
      const angle = (index / SPARKS) * Math.PI * 2 + Math.random() * 0.3;
      const distance = 60 + Math.random() * 90;

      return {
        id: index,
        dx: Math.cos(angle) * distance,
        dy: Math.sin(angle) * distance,
        size: 4 + Math.random() * 5,
        delay: Math.round(Math.random() * 120),
        duration: 900 + Math.round(Math.random() * 700),
        color: `hsl(${hue + (Math.random() * 16 - 8)} 96% ${62 + Math.random() * 16}%)`,
      };
    });

    return {
      id,
      left,
      top,
      delay,
      color: `hsl(${hue} 96% 68%)`,
      sparks,
    };
  });

/** Салют за надписью: залпы вспыхивают один за другим, искры разлетаются и гаснут. */
export const Fireworks = memo(({ active }: { active: boolean }) => {
  const bursts = useMemo(buildBursts, []);

  if (!active) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {bursts.map((burst) => (
        <span
          key={burst.id}
          className="absolute block h-0 w-0"
          style={{ left: `${burst.left}%`, top: `${burst.top}%` }}
        >
          {/* Вспышка в момент разрыва */}
          <span
            className="firework-flash absolute left-0 top-0 rounded-full"
            style={
              {
                "--fcol": burst.color,
                animationDelay: `${burst.delay}ms`,
              } as CSSProperties
            }
          />

          {burst.sparks.map((spark) => (
            <span
              key={spark.id}
              className="firework-spark absolute left-0 top-0 rounded-full"
              style={
                {
                  width: `${spark.size}px`,
                  height: `${spark.size}px`,
                  "--fx": `${spark.dx.toFixed(1)}px`,
                  "--fy": `${spark.dy.toFixed(1)}px`,
                  "--fcol": spark.color,
                  animationDelay: `${burst.delay + spark.delay}ms`,
                  animationDuration: `${spark.duration}ms`,
                } as CSSProperties
              }
            />
          ))}
        </span>
      ))}
    </div>
  );
});
