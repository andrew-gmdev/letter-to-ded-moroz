import { useState } from "react";
import { Power, Volume1, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

const plate =
  "relative flex h-[4.75rem] w-11 shrink-0 flex-col items-center gap-1 rounded-[0.85rem] border border-gold-soft/50 bg-[linear-gradient(160deg,rgba(255,228,182,0.16),rgba(20,12,8,0.82)_58%)] p-1.5 shadow-[inset_0_1px_0_rgba(255,232,196,0.35),inset_0_-3px_8px_rgba(0,0,0,0.55),0_10px_18px_-10px_rgba(0,0,0,0.85)] backdrop-blur-sm transition-colors duration-300 focus:outline-none [-webkit-tap-highlight-color:transparent] sm:h-[5.25rem] sm:w-12";

const glassHighlight =
  "pointer-events-none absolute inset-0 rounded-[0.55rem] bg-[linear-gradient(150deg,rgba(255,255,255,0.32),rgba(255,255,255,0)_46%)]";

type RadioPowerButtonProps = {
  enabled: boolean;
  onToggle: () => void;
};

/** Кнопка питания радио: узкая вытянутая пластина с лампой во всю лицевую сторону. */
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
        "lamp-face relative flex w-full flex-1 items-center justify-center rounded-[0.55rem]",
        enabled && "lamp-face--on",
      )}
    >
      <span aria-hidden="true" className={glassHighlight} />
    </span>

    <Power
      className={cn(
        "h-3.5 w-3.5 shrink-0 transition-colors duration-300",
        enabled ? "text-[rgb(255_188_128)]" : "text-paper/45",
      )}
      strokeWidth={1.9}
    />
  </button>
);

type RadioVolumeButtonProps = {
  volume: number;
  onVolumeChange: (value: number) => void;
};

/** Кнопка громкости: лампа-уровень во всю лицевую сторону и вертикальный полупрозрачный ползунок. */
export const RadioVolumeButton = ({ volume, onVolumeChange }: RadioVolumeButtonProps) => {
  const [open, setOpen] = useState(false);

  const VolumeIcon = volume <= 0.01 ? VolumeX : volume < 0.55 ? Volume1 : Volume2;
  const fill = Math.round(Math.min(1, Math.max(0, volume)) * 100);

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Громкость"
        className={plate}
      >
        <span className="lamp-face relative block w-full flex-1 overflow-hidden rounded-[0.55rem]">
          <span
            aria-hidden="true"
            className="lamp-fill absolute inset-x-0 bottom-0 block rounded-b-[0.55rem]"
            style={{ height: `${fill}%` }}
          />
          <span aria-hidden="true" className={glassHighlight} />
        </span>

        <VolumeIcon
          className="h-3.5 w-3.5 shrink-0 text-[rgb(255_196_136)] transition-colors duration-300"
          strokeWidth={1.9}
        />
      </button>

      {open && (
        <div className="absolute bottom-full left-1/2 z-10 mb-2 flex w-11 -translate-x-1/2 justify-center rounded-[0.85rem] border border-gold-soft/35 bg-ink/50 py-3 shadow-[0_8px_22px_rgba(8,5,3,0.5)] backdrop-blur-md sm:w-12">
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={volume}
            onChange={(event) => onVolumeChange(Number(event.target.value))}
            aria-label="Громкость"
            className="dial-fader"
          />
        </div>
      )}
    </div>
  );
};
