import { useRef, useState, type PointerEvent as ReactPointerEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Power, Volume1, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

const plate =
  "relative flex h-[4.75rem] w-11 shrink-0 flex-col items-center rounded-[0.85rem] border border-gold-soft/40 bg-[linear-gradient(160deg,rgba(255,228,182,0.14),rgba(20,12,8,0.86)_58%)] p-1.5 shadow-[inset_0_1px_0_rgba(255,232,196,0.3),inset_0_-3px_8px_rgba(0,0,0,0.55),0_10px_18px_-10px_rgba(0,0,0,0.85)] backdrop-blur-sm transition-colors duration-300 focus:outline-none [-webkit-tap-highlight-color:transparent] sm:h-[5.25rem] sm:w-12";

const glassHighlight =
  "pointer-events-none absolute inset-0 rounded-[0.6rem] bg-[linear-gradient(150deg,rgba(255,255,255,0.3),rgba(255,255,255,0)_46%)]";

type RadioPowerButtonProps = {
  enabled: boolean;
  onToggle: () => void;
};

/** Кнопка питания радио: вытянутая пластина, лампу во всю лицевую сторону. */
export const RadioPowerButton = ({ enabled, onToggle }: RadioPowerButtonProps) => (
  <button
    type="button"
    onClick={onToggle}
    aria-pressed={enabled}
    aria-label={enabled ? "Выключить радио" : "Включить радио"}
    className={plate}
  >
    <span
      className={cn(
        "lamp-face relative flex w-full flex-1 items-center justify-center rounded-[0.6rem]",
        enabled && "lamp-face--power",
      )}
    >
      <span aria-hidden="true" className={glassHighlight} />
      <Power
        className={cn(
          "relative z-10 h-[1.15rem] w-[1.15rem] transition-colors duration-300 sm:h-5 sm:w-5",
          enabled ? "text-[rgb(72_16_10)]" : "text-paper/35",
        )}
        strokeWidth={2}
      />
    </span>
  </button>
);

type RadioVolumeButtonProps = {
  volume: number;
  onVolumeChange: (value: number) => void;
};

/** Кнопка громкости: янтарная лампа во всю лицевую сторону и широкий вертикальный фейдер. */
export const RadioVolumeButton = ({ volume, onVolumeChange }: RadioVolumeButtonProps) => {
  const [open, setOpen] = useState(false);
  const draggingRef = useRef(false);
  const faderRef = useRef<HTMLDivElement | null>(null);

  const fill = Math.round(Math.min(1, Math.max(0, volume)) * 100);
  const lit = volume > 0.02;
  const VolumeIcon = volume <= 0.01 ? VolumeX : volume < 0.55 ? Volume1 : Volume2;

  const updateFromPointer = (clientY: number) => {
    const el = faderRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const ratio = 1 - (clientY - rect.top) / rect.height;
    onVolumeChange(Math.min(1, Math.max(0, ratio)));
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    draggingRef.current = true;
    updateFromPointer(event.clientY);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromPointer(event.clientY);
  };

  const handlePointerEnd = () => {
    draggingRef.current = false;
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowUp" || event.key === "ArrowRight") {
      event.preventDefault();
      onVolumeChange(Math.min(1, volume + 0.05));
    }
    if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
      event.preventDefault();
      onVolumeChange(Math.max(0, volume - 0.05));
    }
  };

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Громкость"
        className={plate}
      >
        <span
          className={cn(
            "lamp-face relative flex w-full flex-1 items-center justify-center rounded-[0.6rem]",
            lit && "lamp-face--amber",
          )}
        >
          <span aria-hidden="true" className={glassHighlight} />
          <VolumeIcon
            className={cn(
              "relative z-10 h-[1.15rem] w-[1.15rem] transition-colors duration-300 sm:h-5 sm:w-5",
              lit ? "text-[rgb(74_38_8)]" : "text-paper/35",
            )}
            strokeWidth={2}
          />
        </span>
      </button>

      {open && (
        <div className="absolute bottom-full left-1/2 z-10 mb-2 flex w-11 -translate-x-1/2 justify-center rounded-[0.85rem] border border-gold-soft/35 bg-ink/50 px-2 py-3 shadow-[0_8px_22px_rgba(8,5,3,0.5)] backdrop-blur-md sm:w-12">
          <div
            ref={faderRef}
            role="slider"
            tabIndex={0}
            aria-label="Громкость"
            aria-orientation="vertical"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={fill}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onKeyDown={handleKeyDown}
            className="relative h-28 w-full cursor-pointer touch-none select-none focus:outline-none"
          >
            {/* широкая полоса, по которой ходит ползунок */}
            <div className="absolute inset-x-0 inset-y-0 overflow-hidden rounded-full bg-white/12 shadow-[inset_0_1px_3px_rgba(0,0,0,0.6),inset_0_0_0_1px_rgba(255,225,180,0.14)] backdrop-blur-sm">
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 rounded-full bg-[linear-gradient(180deg,hsl(42_100%_80%),hsl(30_98%_56%))] opacity-80 shadow-[0_0_10px_rgba(255,180,90,0.5)] transition-[height] duration-100"
                style={{ height: `${fill}%` }}
              />
            </div>

            {/* сам ползунок — широкий, во всю полосу */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 h-2.5 -translate-y-1/2 rounded-[0.45rem] border border-gold-soft/70 bg-[linear-gradient(180deg,hsl(44_100%_88%),hsl(34_95%_60%))] shadow-[0_0_8px_rgba(255,190,100,0.65),0_2px_4px_rgba(0,0,0,0.5)] transition-[top] duration-100"
              style={{ top: `${100 - fill}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
