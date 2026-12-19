const SIZE = 1000;

/** Зёрна вариантов узора: каждый даёт свой рисунок морозных веточек. */
const VARIANT_SEEDS = [11, 29, 47, 83, 131];

export const FROST_VARIANT_COUNT = VARIANT_SEEDS.length;

const seededRandom = (seed: number) => {
  let value = seed % 2147483647;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
};

const line = (x1: number, y1: number, x2: number, y2: number) =>
  `M${x1.toFixed(0)} ${y1.toFixed(0)}L${x2.toFixed(0)} ${y2.toFixed(0)}`;

/** Один «папоротник»: стебель, отходящие от него веточки и иголки. */
const frostFern = (
  rand: () => number,
  x0: number,
  y0: number,
  angle: number,
  length: number,
) => {
  const parts: string[] = [];
  const steps = 11;

  let x = x0;
  let y = y0;
  let heading = angle;
  let stem = `M${x.toFixed(0)} ${y.toFixed(0)}`;

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    heading += (rand() - 0.5) * 0.18;
    const step = length / steps;
    x += Math.cos(heading) * step;
    y += Math.sin(heading) * step;
    stem += `L${x.toFixed(0)} ${y.toFixed(0)}`;

    if (i === 1 || i === steps) continue;

    const twig = length * (1 - t) * (0.22 + rand() * 0.22);
    if (twig < 8) continue;

    for (const side of [-1, 1]) {
      const twigAngle = heading + side * (0.8 + rand() * 0.4);
      const bx = x + Math.cos(twigAngle) * twig;
      const by = y + Math.sin(twigAngle) * twig;
      parts.push(line(x, y, bx, by));

      // Иголки на веточке
      const nx = (x + bx) / 2;
      const ny = (y + by) / 2;
      const needle = twig * 0.34;
      for (const needleSide of [-1, 1]) {
        const needleAngle = twigAngle + needleSide * 0.95;
        parts.push(
          line(
            nx,
            ny,
            nx + Math.cos(needleAngle) * needle,
            ny + Math.sin(needleAngle) * needle,
          ),
        );
      }
    }
  }

  parts.unshift(stem);
  return parts;
};

/** Один вариант морозного узора: веточки из углов, с кромок и ледяные искры. */
const buildVariant = (seed: number) => {
  const rand = seededRandom(seed);
  const parts: string[] = [];

  const corners: Array<[number, number, number]> = [
    [0, 0, Math.PI / 4],
    [SIZE, 0, (Math.PI * 3) / 4],
    [SIZE, SIZE, (-Math.PI * 3) / 4],
    [0, SIZE, -Math.PI / 4],
  ];

  corners.forEach(([cx, cy, baseAngle]) => {
    const count = 2 + Math.floor(rand() * 2);
    for (let i = 0; i < count; i++) {
      const angle = baseAngle + (rand() - 0.5) * 0.9;
      const length = SIZE * (0.34 + rand() * 0.26);
      parts.push(...frostFern(rand, cx, cy, angle, length));
    }
  });

  const edges = 1 + Math.floor(rand() * 3);
  for (let i = 0; i < edges; i++) {
    const side = Math.floor(rand() * 4);
    const along = SIZE * (0.18 + rand() * 0.64);
    const anchors: Array<[number, number, number]> = [
      [along, 0, Math.PI / 2],
      [SIZE, along, Math.PI],
      [along, SIZE, -Math.PI / 2],
      [0, along, 0],
    ];
    const [ex, ey, baseAngle] = anchors[side];
    parts.push(
      ...frostFern(
        rand,
        ex,
        ey,
        baseAngle + (rand() - 0.5) * 0.6,
        SIZE * (0.18 + rand() * 0.16),
      ),
    );
  }

  for (let i = 0; i < 18; i++) {
    const x = rand() * SIZE;
    const y = rand() * SIZE;
    const r = 3 + rand() * 5;
    parts.push(line(x - r, y, x + r, y), line(x, y - r, x, y + r));
  }

  return parts.join("");
};

const cache = new Map<number, string>();

const variantPath = (variant: number) => {
  const index = ((variant % FROST_VARIANT_COUNT) + FROST_VARIANT_COUNT) % FROST_VARIANT_COUNT;
  let path = cache.get(index);
  if (!path) {
    path = buildVariant(VARIANT_SEEDS[index]);
    cache.set(index, path);
  }
  return path;
};

type FrostPatternProps = {
  variant: number;
  className?: string;
};

/** Морозный узор на «стекле» — подложка, которая видна в момент смены обоев. */
export const FrostPattern = ({ variant, className }: FrostPatternProps) => (
  <svg
    viewBox={`0 0 ${SIZE} ${SIZE}`}
    preserveAspectRatio="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d={variantPath(variant)}
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
