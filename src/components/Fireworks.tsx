import { memo, useEffect, useRef } from "react";

const HUES = [36, 44, 52, 14, 348, 196, 282];
const ROCKET_GRAVITY = 0.1;
const SPARK_GRAVITY = 0.026;

type Rocket = {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  targetY: number;
  hue: number;
};

type Spark = {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  life: number;
  ttl: number;
  hue: number;
  size: number;
  twinkle: number;
};

type Flash = { x: number; y: number; life: number; hue: number };

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Салют за надписью: ракеты взлетают с искристым хвостом, разрываются кольцами,
 *  искры расходятся, тяжелеют и гаснут — как настоящее небо после полуночи. */
export const Fireworks = memo(({ active }: { active: boolean }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const flashes: Flash[] = [];

    const burst = (x: number, y: number, hue: number) => {
      // «Ива» — редкий тяжёлый залп с долгими ниспадающими искрами
      const willow = Math.random() < 0.22;
      const count = willow ? 84 : 110 + Math.floor(Math.random() * 40);
      const speed = willow ? rand(1, 1.5) : rand(1.7, 2.6);

      flashes.push({ x, y, life: 0, hue });

      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + rand(-0.05, 0.05);
        // Внешнее кольцо и внутренний «бутон»
        const ring = i % 3 === 0 ? rand(0.42, 0.62) : rand(0.86, 1.06);
        const velocity = speed * ring;

        sparks.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity,
          life: 0,
          ttl: willow ? rand(140, 220) : rand(95, 165),
          hue: i % 4 === 0 ? hue + rand(24, 64) : hue + rand(-8, 8),
          size: rand(1.1, 2.7),
          twinkle: rand(0, Math.PI * 2),
        });
      }
    };

    const launch = () => {
      const x = rand(width * 0.12, width * 0.88);
      const targetY = rand(height * 0.1, height * 0.42);
      const rise = height + 10 - targetY;

      rockets.push({
        x,
        y: height + 10,
        px: x,
        py: height + 10,
        vx: rand(-0.5, 0.5),
        vy: -Math.sqrt(2 * ROCKET_GRAVITY * rise),
        targetY,
        hue: pick(HUES),
      });
    };

    let raf = 0;
    let last = performance.now();
    let frame = 0;
    let nextLaunch = 0;

    // Первый залп — сразу несколько ракет
    for (let i = 0; i < 3; i++) {
      launch();
      rockets[rockets.length - 1].y -= i * rand(40, 90);
    }

    const tick = (now: number) => {
      const dt = Math.min(2.5, (now - last) / 16.6667);
      last = now;
      frame += dt;

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";

      if (frame >= nextLaunch) {
        launch();
        nextLaunch = frame + rand(46, 92);
      }

      // Вспышки разрыва
      for (let i = flashes.length - 1; i >= 0; i--) {
        const flash = flashes[i];
        flash.life += dt;

        if (flash.life > 9) {
          flashes.splice(i, 1);
          continue;
        }

        const radius = 14 + flash.life * 16;
        const alpha = (1 - flash.life / 9) * 0.8;
        const glow = ctx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, radius);
        glow.addColorStop(0, `hsla(${flash.hue}, 100%, 96%, ${alpha})`);
        glow.addColorStop(0.45, `hsla(${flash.hue}, 100%, 74%, ${alpha * 0.55})`);
        glow.addColorStop(1, `hsla(${flash.hue}, 100%, 60%, 0)`);

        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(flash.x, flash.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ракеты
      for (let i = rockets.length - 1; i >= 0; i--) {
        const rocket = rockets[i];
        rocket.px = rocket.x;
        rocket.py = rocket.y;
        rocket.vy += ROCKET_GRAVITY * dt;
        rocket.x += rocket.vx * dt;
        rocket.y += rocket.vy * dt;

        // Свечение вокруг хвоста ракеты
        ctx.beginPath();
        ctx.moveTo(rocket.px, rocket.py);
        ctx.lineTo(rocket.x, rocket.y);
        ctx.strokeStyle = `hsla(${rocket.hue}, 100%, 62%, 0.24)`;
        ctx.lineWidth = 8;
        ctx.stroke();

        // Раскалённая нить
        ctx.beginPath();
        ctx.moveTo(rocket.px, rocket.py);
        ctx.lineTo(rocket.x, rocket.y);
        ctx.strokeStyle = `hsla(${rocket.hue}, 100%, 86%, 0.95)`;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Яркая головка
        ctx.beginPath();
        ctx.arc(rocket.x, rocket.y, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = "hsla(40, 100%, 94%, 0.95)";
        ctx.fill();

        // Искры, осыпающиеся с хвоста
        for (let s = 0; s < 2; s++) {
          sparks.push({
            x: rocket.x + rand(-2, 2),
            y: rocket.y + rand(0, 8),
            px: rocket.x,
            py: rocket.y + rand(0, 8),
            vx: rand(-0.4, 0.4),
            vy: rand(0.2, 0.9),
            life: 0,
            ttl: rand(14, 30),
            hue: 38,
            size: rand(0.8, 1.5),
            twinkle: rand(0, Math.PI * 2),
          });
        }

        if (rocket.vy > -1.2 || rocket.y <= rocket.targetY) {
          burst(rocket.x, rocket.y, rocket.hue);
          rockets.splice(i, 1);
        }
      }

      // Искры
      for (let i = sparks.length - 1; i >= 0; i--) {
        const spark = sparks[i];
        spark.life += dt;

        if (spark.life >= spark.ttl) {
          sparks.splice(i, 1);
          continue;
        }

        spark.px = spark.x;
        spark.py = spark.y;
        spark.vx *= Math.pow(0.99, dt);
        spark.vy = spark.vy * Math.pow(0.99, dt) + SPARK_GRAVITY * dt;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;

        const k = spark.life / spark.ttl;
        const fade = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
        const twinkle = 0.68 + 0.32 * Math.sin(spark.life * 0.5 + spark.twinkle);
        const alpha = Math.max(0, fade * twinkle);
        const light = 76 - 26 * k;

        // Мягкое сияние вокруг искры
        ctx.beginPath();
        ctx.moveTo(spark.px, spark.py);
        ctx.lineTo(spark.x, spark.y);
        ctx.strokeStyle = `hsla(${spark.hue}, 100%, 60%, ${alpha * 0.26})`;
        ctx.lineWidth = spark.size * 3.6;
        ctx.stroke();

        // Раскалённая нить
        ctx.beginPath();
        ctx.moveTo(spark.px, spark.py);
        ctx.lineTo(spark.x, spark.y);
        ctx.strokeStyle = `hsla(${spark.hue}, 100%, ${light}%, ${alpha})`;
        ctx.lineWidth = spark.size;
        ctx.stroke();

        // Белый блик в голове искры
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, spark.size * 0.6, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(0, 0%, 100%, ${alpha * 0.8})`;
        ctx.fill();
      }

      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
});
