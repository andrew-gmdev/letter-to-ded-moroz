import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Power, Volume1, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

const plate =
  "relative flex h-[5.5rem] w-8 shrink-0 flex-col items-center gap-1 rounded-[0.8rem] border border-gold-soft/50 bg-[linear-gradient(160deg,rgba(255,228,182,0.16),rgba(20,12,8,0.82)_58%)] p-1 shadow-[inset_0_1px_0_rgba(255,232,196,0.35),inset_0_-3px_8px_rgba(0,0,0,0.55),0_10px_18px_-10px_rgba(0,0,0,0.85)] backdrop-blur-sm transition-colors duration-300 [-webkit-tap-highlight-color:transparent] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-soft/60 sm:h-[6.25rem] sm:w-9";

const glassHighlight =
  "pointer-events-none absolute inset-0 rounded-[0.5rem] bg-[linear-gradient(150deg,rgba(255,255,255,0.3),rgba(255,255,255,0)_46%)]";

type RadioPowerButtonProps = {
  enabled: boolean;
  onToggle: () => void;
};

/** Кнопка питания радио: узкая пластина с ребристой красной лампой во всю лицевую сторону. */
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
        "lamp-face lamp-face--power relative flex w-full flex-1 items-center justify-center rounded-[0.5rem]",
        enabled && "lamp-face--on",
      )}
    >
      <span aria-hidden="true" className="lamp-ribs" />
      <span aria-hidden="true" className="lamp-core" />
      <span aria-hidden="true" className={glassHighlight} />
    </span>

    <Power
      className={cn(
        "h-3.5 w-3.5 shrink-0 transition-colors duration-300",
        enabled ? "text-[rgb(255_150_118)]" : "text-paper/45",
      )}
      strokeWidth={1.9}
    />
  </button>
);

type RadioVolumeButtonProps = {
  volume: number;
  onVolumeChange: (value: number) => void;
};

/** Кнопка громкости: янтарная лампа-уровень и вертикальный ползунок во всю ширину пластины. */
export const RadioVolumeButton = ({ volume, onVolumeChange }: RadioVolumeButtonProps) => {
  const [open, setOpen] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const level = Math.min(1, Math.max(0, volume));
  const fill = Math.round(level * 100);
  const VolumeIcon = volume <= 0.01 ? VolumeX : volume < 0.55 ? Volume1 : Volume2;

  const commit = (next: number) => onVolumeChange(Math.round(Math.min(1, Math.max(0, next)) * 50) / 50);

  const setFromPointer = (clientY: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    commit(1 - (clientY - rect.top) / rect.height);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragging.current = true;
    setFromPointer(event.clientY);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    setFromPointer(event.clientY);
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    dragging.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step =
      event.key === "ArrowUp" || event.key === "ArrowRight"
        ? 0.05
        : event.key === "ArrowDown" || event.key === "ArrowLeft"
          ? -0.05
          : event.key === "PageUp"
            ? 0.2
            : event.key === "PageDown"
              ? -0.2
              : 0;

    if (step !== 0) {
      event.preventDefault();
      commit(level + step);
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      commit(0);
    } else if (event.key === "End") {
      event.preventDefault();
      commit(1);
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
            "lamp-face lamp-face--amber relative block w-full flex-1 overflow-hidden rounded-[0.5rem]",
            fill > 0 && "lamp-face--lit",
          )}
        >
          <span aria-hidden="true" className="lamp-ribs" />
          <span aria-hidden="true" className="lamp-fill" style={{ height: `${fill}%` }} />
          <span aria-hidden="true" className={glassHighlight} />
        </span>

        <VolumeIcon
          className={cn(
            "h-3.5 w-3.5 shrink-0 transition-colors duration-300",
            fill > 0 ? "text-[rgb(255_196_126)]" : "text-paper/45",
          )}
          strokeWidth={1.9}
        />
      </button>

      {open && (
        <div className="absolute inset-x-0 bottom-full z-20 mb-2 rounded-[0.8rem] border border-gold-soft/35 bg-ink/55 p-1.5 shadow-[0_8px_22px_rgba(8,5,3,0.55)] backdrop-blur-md">
          <div
            ref={trackRef}
            role="slider"
            tabIndex={0}
            aria-label="Громкость"
            aria-orientation="vertical"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={fill}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={handleKeyDown}
            className="relative h-28 w-full cursor-ns-resize touch-none select-none rounded-[0.5rem] focus:outline-none focus-visible:ring-1 focus-visible:ring-gold-soft/70 sm:h-32"
          >
            <span aria-hidden="true" className="fader-rail" />
            <span
              aria-hidden="true"
              className="fader-knob"
              style={{ bottom: `calc(0.5rem + (100% - 1rem) * ${level})` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
