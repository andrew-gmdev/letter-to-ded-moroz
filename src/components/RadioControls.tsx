import { useState } from "react";
import { Power, Volume1, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

type RadioControlsProps = {
  enabled: boolean;
  onToggle: () => void;
  volume: number;
  onVolumeChange: (value: number) => void;
};

const buttonClass =
  "flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-sm transition-colors duration-300 focus:outline-none [-webkit-tap-highlight-color:transparent]";

/** Кнопки радио: питание и громкость, как на корпусе старого приёмника. */
export const RadioControls = ({
  enabled,
  onToggle,
  volume,
  onVolumeChange,
}: RadioControlsProps) => {
  const [volumeOpen, setVolumeOpen] = useState(false);
  const VolumeIcon = volume <= 0.01 ? VolumeX : volume < 0.55 ? Volume1 : Volume2;

  return (
    <div className="absolute right-[calc(0.9rem+env(safe-area-inset-right,0px))] top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-3">
      {/* Питание радио */}
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={enabled}
        aria-label={enabled ? "Выключить радио" : "Включить радио"}
        className={cn(
          buttonClass,
          enabled
            ? "border-[rgb(255_120_95)]/70 bg-ink/45 text-[rgb(255_146_116)] shadow-[0_0_10px_rgba(255,96,72,0.55),0_0_22px_rgba(255,64,44,0.35)]"
            : "border-gold-soft/30 bg-ink/35 text-paper/50",
        )}
      >
        <Power className="h-[1.15rem] w-[1.15rem]" strokeWidth={1.8} />
      </button>

      {/* Громкость */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setVolumeOpen((open) => !open)}
          aria-expanded={volumeOpen}
          aria-label="Громкость"
          className={cn(buttonClass, "border-gold-soft/40 bg-ink/35 text-gold-soft")}
        >
          <VolumeIcon className="h-[1.15rem] w-[1.15rem]" strokeWidth={1.8} />
        </button>

        {volumeOpen && (
          <div className="absolute right-full top-1/2 mr-2 -translate-y-1/2 rounded-full border border-gold-soft/30 bg-ink/60 px-3.5 py-2 shadow-[0_6px_20px_rgba(10,6,4,0.45)] backdrop-blur-sm">
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(event) => onVolumeChange(Number(event.target.value))}
              aria-label="Громкость"
              className="block h-1 w-24 cursor-pointer accent-[hsl(var(--gold-soft))]"
            />
          </div>
        )}
      </div>
    </div>
  );
};
