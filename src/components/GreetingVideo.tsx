import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Play } from "lucide-react";

type GreetingVideoProps = {
  src: string;
  /** Показывать ли видео: оно всегда наготове и стартует с первого кадра. */
  visible: boolean;
  /** Видео доиграло до конца. */
  onEnded: () => void;
};

type Crop = { x: number; y: number; w: number; h: number };

const FULL_FRAME: Crop = { x: 0, y: 0, w: 1, h: 1 };

/** Найденные однажды границы картинки — при повторе искать заново не нужно. */
let cachedCrop: Crop | null = null;

/** Мягкие края видео: одинаковая ширина растворения со всех сторон, в пикселях. */
/** По бокам видео стыкуется с краями экрана без растворения, мягкие края — только сверху и снизу. */
const FEATHER_MASK =
  "linear-gradient(to bottom, transparent 0px, black 50px, black calc(100% - 50px), transparent 100%)";

const FEATHER_STYLE: CSSProperties = {
  WebkitMaskImage: FEATHER_MASK,
  WebkitMaskComposite: "source-in",
  maskImage: FEATHER_MASK,
  maskComposite: "intersect",
};

/** Ищет на кадре саму картинку: если видео с чёрными полями, находит их границы. */
const findContentBox = (video: HTMLVideoElement): Crop | null => {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  try {
    const width = 128;
    const height = Math.max(1, Math.round((vh / vw) * width));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.drawImage(video, 0, 0, width, height);
    const { data } = ctx.getImageData(0, 0, width, height);

    // Считаем, сколько светлых пикселей в каждом столбце и каждой строке:
    // так границы картинки находятся надёжно, без тёмных краёв полей
    const colBright = new Array<number>(width).fill(0);
    const rowBright = new Array<number>(height).fill(0);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];

        if (data[i + 3] > 8 && lum > 24) {
          colBright[x]++;
          rowBright[y]++;
        }
      }
    }

    // Порог совсем низкий: тёмные, но живые края картинки (деревья, посох) не обрезаем,
    // а настоящие чёрные поля не содержат почти ничего светлого
    const colFloor = height * 0.025;
    const rowFloor = width * 0.025;

    let minX = 0;
    while (minX < width && colBright[minX] < colFloor) minX++;
    let maxX = width - 1;
    while (maxX > minX && colBright[maxX] < colFloor) maxX--;
    let minY = 0;
    while (minY < height && rowBright[minY] < rowFloor) minY++;
    let maxY = height - 1;
    while (maxY > minY && rowBright[maxY] < rowFloor) maxY--;

    if (minX >= width || maxX <= minX || minY >= height || maxY <= minY) return null;

    const x = minX / width;
    const y = minY / height;
    const right = (maxX + 1) / width;
    const bottom = (maxY + 1) / height;

    return { x, y, w: right - x, h: bottom - y };
  } catch {
    return null;
  }
};

/** Полноэкранное видео поздравления. Если браузер не пустил звук сам — просит одно касание. */
export const GreetingVideo = ({ src, visible, onEnded }: GreetingVideoProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [crop, setCrop] = useState<Crop>(cachedCrop ?? FULL_FRAME);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const detectedRef = useRef(cachedCrop !== null);

  const start = () => {
    const video = videoRef.current;
    if (!video) return;

    const attempt = video.play();

    if (attempt) {
      attempt
        .then(() => setBlocked(false))
        .catch(() => setBlocked(true));
    }
  };

  // Видео всегда загружено заранее; показ стартует с первого кадра, как только его показали
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onMeta = () => {
      if (!video.videoWidth || !video.videoHeight) return;
      setNatural({ w: video.videoWidth, h: video.videoHeight });
    };

    const tryDetect = () => {
      if (detectedRef.current || !video.videoWidth) return;

      const found = findContentBox(video);
      if (!found) return;

      detectedRef.current = true;
      cachedCrop = found;
      setCrop(found);
    };

    const onData = () => {
      onMeta();
      tryDetect();
    };

    // Если первый кадр ещё тёмный — пробуем ещё раз чуть позже, уже на ходу
    const onTime = () => {
      if (video.currentTime >= 0.3) tryDetect();
    };

    if (video.readyState >= 1) onMeta();
    if (video.readyState >= 2) tryDetect();

    video.addEventListener("loadedmetadata", onMeta);
    video.addEventListener("loadeddata", onData);
    video.addEventListener("timeupdate", onTime);

    return () => {
      video.removeEventListener("loadedmetadata", onMeta);
      video.removeEventListener("loadeddata", onData);
      video.removeEventListener("timeupdate", onTime);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Показ с самого начала, когда видео вышло на экран; в остальное время — пауза
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (!visible) {
      video.pause();
      // Пока видео скрыто, возвращаем его на самый первый кадр, чтобы при повторе
      // не мелькнул последний кадр прошлого показа
      try {
        if (video.currentTime > 0) video.currentTime = 0;
      } catch {
        // перемотать не вышло — не страшно
      }
      return;
    }

    try {
      if (video.currentTime > 0.05) video.currentTime = 0;
    } catch {
      // перемотать не вышло — играем как есть
    }

    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Размер экрана — чтобы вписать в него саму картинку из видео
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const update = () => setBox({ w: element.clientWidth, h: element.clientHeight });
    update();

    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Вписываем найденную картинку в экран целиком, без обрезки
  const layout = (() => {
    if (!natural.w || !natural.h || !box.w || !box.h) {
      return {
        frame: {
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
        } as CSSProperties,
        video: {
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "contain",
        } as CSSProperties,
      };
    }

    const scale = Math.min(box.w / (crop.w * natural.w), box.h / (crop.h * natural.h));
    const contentW = crop.w * natural.w * scale;
    const contentH = crop.h * natural.h * scale;

    return {
      frame: {
        position: "absolute",
        left: `${(box.w - contentW) / 2}px`,
        top: `${(box.h - contentH) / 2}px`,
        width: `${contentW}px`,
        height: `${contentH}px`,
        overflow: "hidden",
      } as CSSProperties,
      video: {
        position: "absolute",
        width: `${natural.w * scale}px`,
        height: `${natural.h * scale}px`,
        maxWidth: "none",
        left: `${-crop.x * natural.w * scale}px`,
        top: `${-crop.y * natural.h * scale}px`,
      } as CSSProperties,
    };
  })();

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 z-[60] overflow-hidden ${visible ? "visible" : "invisible"}`}
    >
      {/* Само видео с мягкими, растворёнными краями */}
      <div style={{ ...layout.frame, ...FEATHER_STYLE }}>
        <video
          ref={videoRef}
          src={src}
          playsInline
          preload="auto"
          style={layout.video}
          onEnded={onEnded}
          onError={onEnded}
        />
      </div>

      {blocked && (
        <button
          type="button"
          onClick={start}
          className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-[hsl(210_35%_18%_/_0.55)] text-paper [-webkit-tap-highlight-color:transparent]"
        >
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-crimson shadow-[0_0_30px_hsl(355_62%_38%_/_0.6)]">
            <Play className="h-8 w-8 translate-x-[2px] fill-current" />
          </span>
          <span className="font-display text-[clamp(1.5rem,5vw,2.4rem)] leading-none text-gold-soft">
            Включить поздравление
          </span>
        </button>
      )}
    </div>
  );
};
