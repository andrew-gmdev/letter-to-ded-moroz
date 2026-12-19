import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Power, Volume1, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

const plate =
  "relative h-[5.5rem] w-8 shrink-0 rounded-[0.5rem] bg-paper/[0.07] p-1 transition-colors duration-300 [-webkit-tap-highlight-color:transparent] focus:outline-none sm:h-[6.25rem] sm:w-9";

const glassHighlight =
  "pointer-events-none absolute inset-0 rounded-[0.35rem] bg-[linear-gradient(128deg,rgba(255,255,255,0.45)_0%,rgba(255,255,255,0.12)_24%,rgba(255,255,255,0)_44%)]";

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
        "lamp-face lamp-face--power absolute inset-1 flex items-center justify-center rounded-[0.35rem]",
        enabled && "lamp-face--on",
      )}
    >
      <span aria-hidden="true" className="lamp-glow" />
      <span aria-hidden="true" className="lamp-ribs" />
      <span aria-hidden="true" className="lamp-core" />
      <span aria-hidden="true" className={glassHighlight} />

      <Power
        className={cn(
          "relative h-4 w-4 transition-colors duration-300",
          enabled
            ? "text-[rgb(255_236_214)] drop-shadow-[0_1px_2px_rgb(92_12_4/0.75)]"
            : "text-paper/45",
        )}
        strokeWidth={1.9}
      />
    </span>
  </button>
);

type RadioVolumeButtonProps = {
  volume: number;
  enabled: boolean;
  onVolumeChange: (value: number) => void;
};

/** Кнопка громкости: янтарная лампа во всю лицевую сторону и вертикальный ползунок во всю ширину пластины. */
export const RadioVolumeButton = ({ volume, enabled, onVolumeChange }: RadioVolumeButtonProps) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: globalThis.PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [open]);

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

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragging.current = true;
    setFromPointer(event.clientY);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    setFromPointer(event.clientY);
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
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
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Громкость"
        className={plate}
      >
        <span
          className={cn(
            "lamp-face lamp-face--amber absolute inset-1 flex items-center justify-center rounded-[0.35rem]",
            enabled && "lamp-face--on",
          )}
        >
          <span aria-hidden="true" className="lamp-glow" />
          <span aria-hidden="true" className="lamp-ribs" />
          <span aria-hidden="true" className="lamp-core" />
          <span aria-hidden="true" className={glassHighlight} />

          <VolumeIcon
            className={cn(
              "relative h-4 w-4 transition-colors duration-300",
              enabled
                ? "text-[rgb(94_44_10)] drop-shadow-[0_1px_0_rgb(255_230_176/0.45)]"
                : "text-paper/45",
            )}
            strokeWidth={1.9}
          />
        </span>
      </button>

      <div
        aria-hidden={!open}
        className={cn(
          "absolute inset-x-0 bottom-full z-20 mb-2 origin-bottom rounded-[0.85rem] bg-white/[0.09] p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),inset_0_0_0_1px_rgba(255,255,255,0.07),0_12px_28px_-10px_rgba(6,4,2,0.55)] backdrop-blur-xl transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none",
          open
            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
            : "pointer-events-none translate-y-1.5 scale-95 opacity-0",
        )}
      >
        <div
          ref={trackRef}
          role="slider"
          tabIndex={open ? 0 : -1}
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
          className="relative h-28 w-full cursor-ns-resize touch-none select-none rounded-[0.5rem] focus:outline-none sm:h-32"
        >
          <span aria-hidden="true" className="fader-rail" />
          <span
            aria-hidden="true"
            className="fader-knob"
            style={{ bottom: `calc(0.5rem + (100% - 1rem) * ${level})` }}
          />
        </div>
      </div>
    </div>
  );
};
