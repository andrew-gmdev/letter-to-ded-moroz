import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";

type GreetingVideoProps = {
  src: string;
  /** Видео доиграло до конца. */
  onEnded: () => void;
};

/** Полноэкранное видео поздравления. Если браузер не пустил звук сам — просит одно касание. */
export const GreetingVideo = ({ src, onEnded }: GreetingVideoProps) => {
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

  useEffect(() => {
    start();
  }, []);

  return (
    <div className="absolute inset-0 z-[60] bg-black">
      <video
        ref={videoRef}
        src={src}
        playsInline
        autoPlay
        className="h-full w-full object-contain"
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
