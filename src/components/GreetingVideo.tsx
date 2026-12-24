import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Play } from "lucide-react";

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

/** Полноэкранное видео поздравления: во всю ширину экрана, без обрезки боков. */
export const GreetingVideo = ({ src, visible, onEnded }: GreetingVideoProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [blocked, setBlocked] = useState(false);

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

    try {
      if (video.currentTime > 0.05) video.currentTime = 0;
    } catch {
      // перемотать не вышло — играем как есть
    }

    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  return (
    <div
      className={`absolute inset-0 z-[60] flex items-center justify-center overflow-hidden ${
        visible ? "visible" : "invisible"
      }`}
    >
      {/* Видео во всю ширину экрана; высота — по его пропорциям, остальное закрывают узоры.
          Лёгкое увеличение прячет тонкие чёрные полоски по краям самого видео */}
      <div className="relative w-full overflow-hidden" style={FEATHER_STYLE}>
        <video
          ref={videoRef}
          src={src}
          playsInline
          preload="auto"
          className="block h-auto w-full scale-[1.03] origin-center"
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
