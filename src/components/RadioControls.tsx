import { useState } from "react";
import { Power, Volume1, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

const plate =
  "relative flex shrink-0 flex-col items-center justify-center rounded-full border border-gold-soft/45 bg-[radial-gradient(circle_at_32%_26%,rgba(255,228,182,0.22),rgba(22,13,9,0.78)_62%)] shadow-[inset_0_1px_0_rgba(255,232,196,0.35),inset_0_-3px_8px_rgba(0,0,0,0.55),0_8px_16px_-8px_rgba(0,0,0,0.8)] backdrop-blur-sm transition-colors duration-300 focus:outline-none [-webkit-tap-highlight-color:transparent]";

type RadioPowerButtonProps = {
  enabled: boolean;
  onToggle: () => void;
};

/** Кнопка питания радио с лампочкой-индикатором. */
export const RadioPowerButton = ({ enabled, onToggle }: RadioPowerButtonProps) => (
  <button
    type="button"
    onClick={onToggle}
    aria-pressed={enabled}
    aria-label={enabled ? "Выключить радио" : "Включить радио"}
    className={cn(plate, "h-12 w-12 gap-1 sm:h-14 sm:w-14 sm:gap-1.5")}
  >
    <span
      className={cn("radio-lamp h-1.5 w-1.5 rounded-full", enabled && "radio-lamp--hot")}
    />
    <Power
      className={cn(
        "h-4 w-4 transition-colors duration-300 sm:h-[1.15rem] sm:w-[1.15rem]",
        enabled ? "text-[rgb(255_172_140)]" : "text-paper/45",
      )}
      strokeWidth={1.8}
    />
  </button>
);

type RadioVolumeButtonProps = {
  volume: number;
  onVolumeChange: (value: number) => void;
};

/** Кнопка громкости: три лампочки-уровня и ползунок по тапу. */
export const RadioVolumeButton = ({ volume, onVolumeChange }: RadioVolumeButtonProps) => {
  const [open, setOpen] = useState(false);

  const VolumeIcon = volume <= 0.01 ? VolumeX : volume < 0.55 ? Volume1 : Volume2;
  const lit = volume <= 0.01 ? 0 : volume < 0.4 ? 1 : volume < 0.75 ? 2 : 3;

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Громкость"
        className={cn(plate, "h-12 w-12 gap-1 sm:h-14 sm:w-14 sm:gap-1.5")}
      >
        <span className="flex items-center gap-[3px]">
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className={cn(
                "radio-lamp h-[0.3rem] w-[0.3rem] rounded-full sm:h-[0.35rem] sm:w-[0.35rem]",
                index < lit && "radio-lamp--on",
              )}
            />
          ))}
        </span>
        <VolumeIcon
          className="h-4 w-4 text-gold-soft sm:h-[1.15rem] sm:w-[1.15rem]"
          strokeWidth={1.8}
        />
      </button>

      {open && (
        <div className="absolute bottom-full right-0 mb-2 rounded-2xl border border-gold-soft/35 bg-ink/70 px-3.5 py-2.5 shadow-[0_8px_22px_rgba(8,5,3,0.55)] backdrop-blur-sm">
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={volume}
            onChange={(event) => onVolumeChange(Number(event.target.value))}
            aria-label="Громкость"
            className="block h-1 w-28 cursor-pointer accent-[hsl(var(--gold-soft))]"
          />
        </div>
      )}
    </div>
  );
};
