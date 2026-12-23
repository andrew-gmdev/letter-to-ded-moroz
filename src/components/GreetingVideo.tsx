import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Play } from "lucide-react";

type GreetingVideoProps = {
  src: string;
  /** Видео доиграло до конца. */
  onEnded: () => void;
};

type Crop = { x: number; y: number; w: number; h: number };

const FULL_FRAME: Crop = { x: 0, y: 0, w: 1, h: 1 };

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

    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];

        if (data[i + 3] > 8 && lum > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < 0) return null;

    const padX = width * 0.012;
    const padY = height * 0.012;

    const x = Math.max(0, minX - padX) / width;
    const y = Math.max(0, minY - padY) / height;
    const right = Math.min(width, maxX + 1 + padX) / width;
    const bottom = Math.min(height, maxY + 1 + padY) / height;

    return { x, y, w: right - x, h: bottom - y };
  } catch {
    return null;
  }
};

/** Полноэкранное видео поздравления. Если браузер не пустил звук сам — просит одно касание. */
export const GreetingVideo = ({ src, onEnded }: GreetingVideoProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [crop, setCrop] = useState<Crop>(FULL_FRAME);
  const [box, setBox] = useState({ w: 0, h: 0 });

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

  // Разбираем кадр: определяем, есть ли у видео чёрные поля, и запускаем показ
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let prepared = false;

    const prepare = () => {
      if (prepared || !video.videoWidth) return;
      prepared = true;
      setNatural({ w: video.videoWidth, h: video.videoHeight });

      // Смотрим кадр чуть дальше начала — вдруг первый кадр ещё чёрный
      const sampleAt = Number.isFinite(video.duration)
        ? Math.min(0.4, video.duration * 0.2)
        : 0;

      if (sampleAt > 0.05) {
        try {
          video.currentTime = sampleAt;
          return;
        } catch {
          // не получилось перемотать — смотрим текущий кадр
        }
      }

      finish();
    };

    const finish = () => {
      const found = findContentBox(video);
      if (found) setCrop(found);
      try {
        if (video.currentTime !== 0) video.currentTime = 0;
      } catch {
        // остаёмся на месте
      }
      start();
    };

    const onSeeked = () => finish();

    if (video.readyState >= 1) prepare();
    video.addEventListener("loadedmetadata", prepare);
    video.addEventListener("seeked", onSeeked);

    return () => {
      video.removeEventListener("loadedmetadata", prepare);
      video.removeEventListener("seeked", onSeeked);
    };
  }, []);

  // Вписываем найденную картинку в экран целиком, без обрезки
  const videoStyle: CSSProperties = (() => {
    if (!natural.w || !natural.h || !box.w || !box.h) {
      return { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" };
    }

    const scale = Math.min(box.w / (crop.w * natural.w), box.h / (crop.h * natural.h));
    const displayW = natural.w * scale;
    const displayH = natural.h * scale;
    const centerX = (crop.x + crop.w / 2) * natural.w * scale;
    const centerY = (crop.y + crop.h / 2) * natural.h * scale;

    return {
      position: "absolute",
      width: `${displayW}px`,
      height: `${displayH}px`,
      maxWidth: "none",
      left: `${box.w / 2 - centerX}px`,
      top: `${box.h / 2 - centerY}px`,
    };
  })();

  return (
    <div ref={containerRef} className="absolute inset-0 z-[60] overflow-hidden bg-black">
      <video
        ref={videoRef}
        src={src}
        playsInline
        autoPlay
        style={videoStyle}
        onEnded={onEnded}
        onError={onEnded}
      />

      {blocked && (
        <button
          type="button"
          onClick={start}
          className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-black/60 text-paper [-webkit-tap-highlight-color:transparent]"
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
