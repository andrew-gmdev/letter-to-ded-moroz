import { useState } from "react";
import { CountdownTimer } from "@/components/CountdownTimer";
import { IllustrationSlideshow } from "@/components/IllustrationSlideshow";
import { NewYearClock } from "@/components/NewYearClock";
import { RadioPowerButton } from "@/components/RadioControls";
import { Snowfall } from "@/components/Snowfall";
import { useCountdown } from "@/hooks/use-countdown";
import { useRadioSound } from "@/hooks/use-radio-sound";
import { cn } from "@/lib/utils";

const Index = () => {
  const countdown = useCountdown();
  const radio = useRadioSound();
  const [clockActive, setClockActive] = useState(false);

  return (
    <div className="relative h-full w-full overflow-hidden bg-ink font-display antialiased">
      {/* Иллюстрации как обои: на весь экран, под текстом */}
      <IllustrationSlideshow className="absolute inset-0" />

      {/* Затемнение сверху и снизу, чтобы текст читался поверх рисунка */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(18,10,8,0.66)_0%,rgba(18,10,8,0.14)_26%,rgba(18,10,8,0)_46%,rgba(18,10,8,0.22)_64%,rgba(18,10,8,0.6)_84%,rgba(18,10,8,0.86)_100%)]"
      />
      {/* Медленный полупрозрачный снег */}
      <Snowfall />

      <div aria-hidden="true" className="paper-grain pointer-events-none absolute inset-0 z-20" />

      {/* Часы, отбивающие Новый год: всплывают за минуту до полуночи */}
      <NewYearClock
        targetEpoch={countdown.targetEpoch}
        msLeft={countdown.msLeft}
        onActiveChange={setClockActive}
      />

      <main className="relative z-30 flex h-full flex-col items-center justify-between px-6 pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))] pt-[calc(2.5rem+env(safe-area-inset-top,0px))] text-center sm:px-10 sm:pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))] sm:pt-[calc(3.5rem+env(safe-area-inset-top,0px))]">
        <div className="rise mt-10 flex flex-col items-center gap-1 sm:mt-16 sm:gap-2">
          <h1
            className={cn(
              "origin-bottom scale-y-[1.18] text-balance text-[clamp(3.1rem,10.4vw,6.4rem)] leading-[1.08] transition-colors duration-700",
              clockActive
                ? "text-crimson [text-shadow:0_2px_18px_hsl(39_63%_93%_/_0.9)]"
                : "text-glow text-paper",
            )}
          >
            С Новым Годом!
          </h1>
          <p
            className={cn(
              "text-[clamp(2.15rem,6.2vw,3.8rem)] leading-none transition-colors duration-700",
              clockActive
                ? "text-ink [text-shadow:0_2px_14px_hsl(39_63%_93%_/_0.85)]"
                : "text-glow text-gold-soft",
            )}
          >
            {countdown.targetYear}
          </p>
        </div>

        <div
          aria-hidden={clockActive}
          className={cn(
            "flex w-full items-start justify-center gap-3 transition-opacity duration-700 ease-out motion-reduce:transition-none sm:gap-5",
            clockActive ? "pointer-events-none opacity-0" : "opacity-100",
          )}
        >
          {/* Пустое место слева — ровно под ширину кнопки питания, чтобы счётчик стоял по центру */}
          <span aria-hidden="true" className="w-5 shrink-0 sm:w-6" />
          <CountdownTimer countdown={countdown} enabled={radio.enabled} onSwitch={radio.playSwitch} />
          <RadioPowerButton enabled={radio.enabled} onToggle={radio.toggleRadio} />
        </div>
      </main>
    </div>
  );
};

export default Index;
