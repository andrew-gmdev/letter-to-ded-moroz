import { useEffect, useRef, useState, type CSSProperties } from "react";

type GreetingVideoProps = {
  src: string;
  /** Показывать ли видео: оно всегда наготове и стартует с первого кадра. */
  visible: boolean;
  /** Видео доиграло до конца. */
  onEnded: () => void;
};

/** Мягкие края сверху и снизу: растворение в морозные узоры. */
const FEATHER_MASK =
  "linear-gradient(to bottom, transparent 0px, black 50px, black calc(100% - 50px), transparent 100%)";

const FEATHER_STYLE: CSSProperties = {
  WebkitMaskImage: FEATHER_MASK,
  maskImage: FEATHER_MASK,
};

/** Паузы между тихими попытками запуска: телефону нужно время, чтобы разрешить ролик. */
const RETRY_DELAYS = [150, 400, 800, 1500];

/** Пустая прозрачная картинка-плакат: иначе в пустом окне ролика телефон рисует свой значок «плей». */
const BLANK_POSTER =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/** Полноэкранное видео поздравления: во всю ширину экрана, без обрезки боков. */
export const GreetingVideo = ({ src, visible, onEnded }: GreetingVideoProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  /** Пропорции ролика: рамка сразу вертикальная, без скачка из «широкой». */
  const [ratio, setRatio] = useState<number | null>(null);

  // Показ с самого начала, когда видео вышло на экран; в остальное время — пауза
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (!visible) {
      video.pause();
      // Пока видео скрыто, возвращаем его на первый кадр, чтобы при повторе
      // не мелькнул последний кадр прошлого показа
      try {
        if (video.currentTime > 0) video.currentTime = 0;
      } catch {
        // перемотать не вышло — не страшно
      }
      return;
    }

    let cancelled = false;
    let timer: number | null = null;

    // Телефон может не дать ролику стартовать с первого раза — тихо пробуем ещё,
    // а если так и не вышло, просто идём дальше без поздравления
    const attempt = (retry: number) => {
      if (cancelled) return;

      const started = video.play();

      started?.catch(() => {
        if (cancelled) return;

        if (retry >= RETRY_DELAYS.length) {
          onEnded();
          return;
        }

        timer = window.setTimeout(() => attempt(retry + 1), RETRY_DELAYS[retry]);
      });
    };

    try {
      if (video.currentTime > 0.05) video.currentTime = 0;
    } catch {
      // перемотать не вышло — играем как есть
    }

    attempt(0);

    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Окно ролика раскрываем только когда он действительно пошёл: пока телефон
  // примеряется к запуску, в пустом окне он рисует свой значок «плей»
  const shown = visible && playing;

  return (
    <div
      className={`absolute inset-0 z-[60] flex items-center justify-center overflow-hidden ${
        shown ? "visible" : "invisible"
      }`}
    >
      {/* Видео во всю ширину экрана; высота — по его пропорциям, остальное закрывают узоры.
          Лёгкое увеличение прячет тонкие чёрные полоски по краям самого видео */}
      <div
        className="relative w-full overflow-hidden"
        style={{ ...FEATHER_STYLE, aspectRatio: ratio ? `${ratio}` : undefined }}
      >
        <video
          ref={videoRef}
          src={src}
          poster={BLANK_POSTER}
          playsInline
          preload="auto"
          className="block h-full w-full scale-[1.03] origin-center object-cover"
          onLoadedMetadata={(event) => {
            const video = event.currentTarget;
            if (video.videoWidth > 0 && video.videoHeight > 0) {
              setRatio(video.videoWidth / video.videoHeight);
            }
          }}
          onPlaying={() => setPlaying(true)}
          onEnded={onEnded}
          onError={onEnded}
        />
      </div>
    </div>
  );
};
