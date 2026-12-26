import { useEffect, useRef, useState } from "react";
import clockBg from "@/assets/clock/clock-bg.png";
import frostGlass from "@/assets/frost/frost-glass-3.jpg";
import kuranty from "@/assets/audio/kuranty.ogg";
import { VLADIVOSTOK_OFFSET_MS } from "@/hooks/use-countdown";
import { cn } from "@/lib/utils";

/** За сколько до полуночи часы начинают проявляться: к началу последней минуты они уже на экране. */
const REVEAL_MS = 70_000;
/** За сколько до полуночи начинается бой курантов (ровно с начала последней минуты). */
const CHIME_LEAD_MS = 60_000;
/** Сколько часы остаются на экране после полуночи. */
const LINGER_MS = 18_000;
/** Общая приглушённая громкость записей. */
const CHIME_VOLUME = 0.6;

/** Свечение у свечей и бенгальских огней на открытке (координаты картинки 1088×1920). */
const CANDLE_GLOWS = [
  { x: 382, y: 452, r: 150, duration: 5.6, delay: 0 },
  { x: 866, y: 588, r: 150, duration: 6.6, delay: 1.6 },
  { x: 166, y: 1064, r: 140, duration: 6.1, delay: 2.8 },
  { x: 858, y: 1140, r: 145, duration: 7.2, delay: 0.8 },
];

const SPARKLER_GLOWS = [
  { x: 686, y: 428, r: 140, duration: 0.9, delay: 0.1 },
  { x: 172, y: 952, r: 130, duration: 1.05, delay: 0.35 },
  { x: 846, y: 1010, r: 135, duration: 0.75, delay: 0.6 },
];

/** Блики на ёлочных игрушках: красный шар, синие шары и ледяная подвеска. */
const ORNAMENT_GLINTS = [
  { x: 198, y: 738, rx: 26, ry: 12, rot: -38, duration: 5.2, delay: 0.4 },
  { x: 230, y: 772, rx: 8, ry: 8, rot: 0, duration: 6.4, delay: 2.1 },
  { x: 900, y: 862, rx: 22, ry: 10, rot: -32, duration: 5.8, delay: 1.6 },
  { x: 930, y: 898, rx: 7, ry: 7, rot: 0, duration: 6.8, delay: 3.4 },
  { x: 386, y: 1428, rx: 18, ry: 9, rot: -42, duration: 6.2, delay: 2.6 },
  { x: 410, y: 1462, rx: 7, ry: 7, rot: 0, duration: 5.4, delay: 0.9 },
  { x: 678, y: 1456, rx: 30, ry: 14, rot: -34, duration: 5.5, delay: 1.1 },
  { x: 722, y: 1500, rx: 9, ry: 9, rot: 0, duration: 6.6, delay: 3 },
];

/** Положение стрелок на циферблате (0–360°) для момента времени. */
const anglesAt = (epochMs: number) => {
  const total = Math.floor((epochMs + VLADIVOSTOK_OFFSET_MS) / 1000);
  const minutes = Math.floor(total / 60);

  return {
    hour: (minutes % 720) * 0.5,
    minute: (minutes % 60) * 6,
    second: (total % 60) * 6,
  };
};

/** Доворачивает стрелку только вперёд: на 60→0 она не крутится назад. */
const turnForward = (current: number, target: number) =>
  current + ((((target - current) % 360) + 360) % 360);

type NewYearClockProps = {
  /** Момент полуночи по часам приложения (с учётом тестового сдвига). */
  targetEpoch: number;
  /** Сколько миллисекунд осталось до полуночи по Владивостоку. */
  msLeft: number;
  /** Часы вышли на экран или ушли с него. */
  onActiveChange?: (active: boolean) => void;
};

/**
 * Новогодние часы: всплывают на весь экран за минуту до полуночи — как следующий
 * кадр слайдшоу, через морозное стекло. После полуночи стрелки продолжают идти,
 * за надписью мигает тёплый отсвет, а на фоне гремят салюты.
 */
export const NewYearClock = ({ targetEpoch, msLeft, onActiveChange }: NewYearClockProps) => {
  const [visible, setVisible] = useState(false);
  const [struck, setStruck] = useState(false);
  const [armed, setArmed] = useState(false);
  const [angles, setAngles] = useState({ hour: 0, minute: 0, second: 0 });
  const anglesRef = useRef({ hour: 0, minute: 0, second: 0 });
  const startRef = useRef<{ targetEpoch: number; targetRealEpoch: number } | null>(null);
  const chimeRef = useRef<HTMLAudioElement | null>(null);

  // Открытку и морозную вуаль держим уже загруженными и раскодированными:
  // иначе на медленном устройстве картинка может появиться позже надписи
  useEffect(() => {
    [clockBg, frostGlass].forEach((source) => {
      const image = new Image();
      image.src = source;
      void image.decode?.().catch(() => undefined);
    });

    // Куранты тоже готовим заранее: к началу последней минуты их длительность уже известна
    if (!chimeRef.current) {
      const audio = new Audio(kuranty);
      audio.preload = "auto";
      chimeRef.current = audio;
    }
  }, []);

  // Всплываем ровно за минуту до Нового года
  useEffect(() => {
    if (startRef.current || msLeft <= 0 || msLeft > REVEAL_MS) return;

    startRef.current = { targetEpoch, targetRealEpoch: Date.now() + msLeft };
    const initial = anglesAt(targetEpoch - msLeft);
    anglesRef.current = initial;
    setAngles(initial);
    setVisible(true);
  }, [msLeft, targetEpoch]);

  useEffect(() => {
    onActiveChange?.(visible);
  }, [visible, onActiveChange]);

  // Первые кадры — без анимации: стрелки встают на место ещё под морозным стеклом
  useEffect(() => {
    if (!visible) {
      setArmed(false);
      return;
    }

    let first = 0;
    let second = 0;
    first = window.requestAnimationFrame(() => {
      second = window.requestAnimationFrame(() => setArmed(true));
    });

    return () => {
      window.cancelAnimationFrame(first);
      window.cancelAnimationFrame(second);
    };
  }, [visible]);

  // Собственный ход часов: стрелки шагают раз в секунду, в полночь — бой
  useEffect(() => {
    if (!visible) return;

    const start = startRef.current;
    if (!start) return;

    let raf = 0;
    let lastSecond = -1;
    let fired = false;
    let chimeStarted = false;

    const step = () => {
      const toMidnight = start.targetRealEpoch - Date.now();

      if (toMidnight <= -LINGER_MS) {
        chimeRef.current?.pause();
        setVisible(false);
        return;
      }

      // Начало последней минуты: включаем куранты. Если приложение открыли позже,
      // запись ставится на нужное место, чтобы бой совпал с полуночью
      if (!chimeStarted && toMidnight <= CHIME_LEAD_MS) {
        chimeStarted = true;

        const audio = chimeRef.current ?? (chimeRef.current = new Audio(kuranty));
        audio.volume = CHIME_VOLUME;

        const elapsedSec = Math.max(0, (CHIME_LEAD_MS - toMidnight) / 1000);
        const fallbackDuration = CHIME_LEAD_MS / 1000;
        const duration =
          Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : fallbackDuration;
        const offset = Math.min(elapsedSec, Math.max(0, duration - 0.3));

        const playFromOffset = () => {
          try {
            audio.currentTime = offset;
          } catch {
            audio.currentTime = 0;
          }

          void audio.play().catch(() => undefined);
        };

        if (audio.readyState >= 1) playFromOffset();
        else audio.addEventListener("loadedmetadata", playFromOffset, { once: true });
      }

      if (!fired && toMidnight <= 0) {
        fired = true;

        // Стрелки доходят ровно до 12 и замирают
        const current = anglesRef.current;
        const final = {
          hour: turnForward(current.hour, 0),
          minute: turnForward(current.minute, 0),
          second: turnForward(current.second, 0),
        };
        anglesRef.current = final;
        setAngles(final);

        setStruck(true);
        window.dispatchEvent(new CustomEvent("midnight"));
      }

      const epochNow = start.targetEpoch - toMidnight;
      const second = Math.floor(epochNow / 1000);

      // После полуночи часы стоят: стрелки уже на 12
      if (!fired && second !== lastSecond) {
        lastSecond = second;
        const target = anglesAt(epochNow);
        const current = anglesRef.current;
        const next = {
          hour: turnForward(current.hour, target.hour),
          minute: turnForward(current.minute, target.minute),
          second: turnForward(current.second, target.second),
        };
        anglesRef.current = next;
        setAngles(next);
      }

      raf = window.requestAnimationFrame(step);
    };

    raf = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(raf);
      // Часы ушли (например, началось видео) — звук не должен оставаться
      chimeRef.current?.pause();
    };
  }, [visible]);

  const handStyle = (angle: number) => ({
    transform: `rotate(${angle}deg)`,
    transition: armed ? undefined : "none",
  });

  return (
    <div
      aria-hidden={!visible}
      className={cn(
        "pointer-events-none absolute inset-0 z-[15] select-none overflow-hidden transition-opacity ease-out motion-reduce:transition-none",
        visible ? "opacity-100 duration-700" : "opacity-0 duration-[1600ms]",
      )}
    >
      {/* Открытка с часами и стрелки в одних координатах: стрелки всегда попадают в центр */}
      <div className={cn("absolute inset-0 bg-paper", visible && "clock-scene")}>
        {/* Всё содержимое кадра живёт в одном масштабе: стрелки и свечения не съезжают при зуме */}
        <div className={cn("absolute inset-0", visible && "clock-zoom")}>
        {/* Размытая копия той же открытки: закрывает поля сверху и снизу,
            которые остаются, когда экран не совпадает с пропорциями 9:20 */}
        <img
          src={clockBg}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="absolute inset-0 h-full w-full scale-125 object-cover blur-2xl"
        />

        <img
          src={clockBg}
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-contain"
        />

        {/* Разметка открытки нарисована для кадра 1088×1920, а сама картинка — 9:20 (1088×2418).
            Чтобы разметка и картинка совпадали, всё содержимое сдвинуто вниз на 247 единиц:
            центр циферблата 903 превращается в измеренный по картинке 1150 */}
        <svg
          viewBox="0 0 1088 2418"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Новогодние часы"
          className="absolute inset-0 h-full w-full"
        >
          <defs>
            <filter id="ny-hand-shadow" x="-50%" y="-50%" width="200%" height="200%">
              <feDropShadow dx="3" dy="4" stdDeviation="2.5" floodColor="#3b2a14" floodOpacity=".35" />
            </filter>
            <radialGradient id="ny-candle-glow">
              <stop offset="0%" stopColor="hsl(38 100% 80%)" stopOpacity="0.72" />
              <stop offset="42%" stopColor="hsl(32 100% 66%)" stopOpacity="0.32" />
              <stop offset="100%" stopColor="hsl(28 100% 58%)" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="ny-sparkler-glow">
              <stop offset="0%" stopColor="hsl(48 100% 92%)" stopOpacity="0.88" />
              <stop offset="34%" stopColor="hsl(42 100% 76%)" stopOpacity="0.44" />
              <stop offset="100%" stopColor="hsl(38 100% 66%)" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="ny-glint">
              <stop offset="0%" stopColor="hsl(0 0% 100%)" stopOpacity="0.95" />
              <stop offset="45%" stopColor="hsl(45 100% 92%)" stopOpacity="0.5" />
              <stop offset="100%" stopColor="hsl(45 100% 85%)" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Всё содержимое открытки сдвинуто вниз на высоту добавленного поля (903 + 247 = 1150) */}
          <g transform="translate(0 247)">

          {/* Блики на ёлочных игрушках: пробегают и гаснут */}
          {ORNAMENT_GLINTS.map((glint, index) => (
            <g key={`glint-${index}`} transform={`rotate(${glint.rot} ${glint.x} ${glint.y})`}>
              <ellipse
                cx={glint.x}
                cy={glint.y}
                rx={glint.rx}
                ry={glint.ry}
                fill="url(#ny-glint)"
                className="ornament-glint"
                style={{
                  animationDuration: `${glint.duration}s`,
                  animationDelay: `${glint.delay}s`,
                }}
              />
            </g>
          ))}

          {/* Тёплое свечение у свечей */}
          {CANDLE_GLOWS.map((glow, index) => (
            <circle
              key={`candle-${index}`}
              cx={glow.x}
              cy={glow.y}
              r={glow.r}
              fill="url(#ny-candle-glow)"
              className="candle-glow"
              style={{ animationDuration: `${glow.duration}s`, animationDelay: `${glow.delay}s` }}
            />
          ))}

          {/* Искристое свечение бенгальских огней */}
          {SPARKLER_GLOWS.map((glow, index) => (
            <circle
              key={`sparkler-${index}`}
              cx={glow.x}
              cy={glow.y}
              r={glow.r}
              fill="url(#ny-sparkler-glow)"
              className="sparkler-glow"
              style={{ animationDuration: `${glow.duration}s`, animationDelay: `${glow.delay}s` }}
            />
          ))}

          <g filter="url(#ny-hand-shadow)">
            {/* часовая */}
            <g className="clock-hand clock-hand--hour" style={handStyle(angles.hour)}>
              <g transform="translate(535 903)">
                <path
                  fill="#221c17"
                  d="M-5,22 L5,22 L3.6,-52 C13,-58 13,-76 0,-84 C-13,-76 -13,-58 -3.6,-52 Z"
                />
                <circle cx="0" cy="-68" r="5.5" fill="#efe3c6" />
                <path fill="#221c17" d="M-3.4,-82 L0,-108 L3.4,-82 Z" />
              </g>
            </g>

            {/* минутная */}
            <g className="clock-hand clock-hand--minute" style={handStyle(angles.minute)}>
              <g transform="translate(535 903)">
                <path
                  fill="#221c17"
                  d="M-4,26 L4,26 L2.6,-118 C10,-123 10,-137 0,-143 C-10,-137 -10,-123 -2.6,-118 Z"
                />
                <circle cx="0" cy="-130" r="4" fill="#efe3c6" />
                <path fill="#221c17" d="M-2.4,-141 L0,-160 L2.4,-141 Z" />
              </g>
            </g>

            {/* секундная */}
            <g className="clock-hand clock-hand--second" style={handStyle(angles.second)}>
              <g transform="translate(535 903)">
                <path
                  fill="#9b2318"
                  d="M-1.3,40 L1.3,40 L0.8,-168 L0,-174 L-0.8,-168 Z"
                />
                <circle cx="0" cy="30" r="6.5" fill="#9b2318" />
              </g>
            </g>

            {/* латунный колпачок */}
            <g transform="translate(535 903)">
              <circle r="11" fill="#b8892f" />
              <circle r="7" fill="#e2bd62" />
              <circle r="2.6" fill="#7a5a1c" />
            </g>
          </g>
          </g>
        </svg>

        {/* Золотое сияние в момент боя */}
        <div
          className={cn(
            "absolute left-1/2 top-1/2 aspect-square w-[min(170vw,170vh)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,hsl(42_96%_80%_/_0.55),hsl(38_92%_68%_/_0.22)_36%,transparent_64%)] opacity-0 mix-blend-screen blur-3xl",
            struck && "clock-chime",
          )}
        />
        </div>
      </div>

      {/* Морозное стекло: экран сначала затягивает вуаль, затем она тает, открывая часы */}
      {visible && (
        <div aria-hidden="true" className="clock-veil absolute inset-0 overflow-hidden bg-paper">
          <img
            src={frostGlass}
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-45"
          />
        </div>
      )}
    </div>
  );
};
