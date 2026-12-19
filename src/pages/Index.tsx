import { CountdownTimer } from "@/components/CountdownTimer";
import { IllustrationSlideshow } from "@/components/IllustrationSlideshow";
import { RadioPowerButton } from "@/components/RadioControls";
import { Snowfall } from "@/components/Snowfall";
import { useCountdown } from "@/hooks/use-countdown";
import { useRadioSound } from "@/hooks/use-radio-sound";

const Index = () => {
  const countdown = useCountdown();
  const radio = useRadioSound();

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

      <main className="relative z-10 flex h-full flex-col items-center justify-between px-6 pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))] pt-[calc(2.5rem+env(safe-area-inset-top,0px))] text-center sm:px-10 sm:pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))] sm:pt-[calc(3.5rem+env(safe-area-inset-top,0px))]">
        <div
          className="rise mt-10 flex flex-col items-center gap-1 sm:mt-16 sm:gap-2"
          style={{ animationDelay: "60ms" }}
        >
          <h1 className="text-glow origin-bottom scale-y-[1.18] text-balance text-[clamp(3.1rem,10.4vw,6.4rem)] leading-[1.08] text-paper">
            С Новым Годом!
          </h1>
          <p className="text-glow text-[clamp(2.15rem,6.2vw,3.8rem)] leading-none text-gold-soft">
            {countdown.targetYear}
          </p>
        </div>

        <div className="relative flex w-full items-start justify-center">
          {/* Счётчик стоит по центру экрана: поля по бокам одинаковые, лампа питания
              вынесена из потока и примыкает к правому краю экрана */}
          <div className="flex w-full justify-center px-3 sm:px-5">
            <CountdownTimer countdown={countdown} enabled={radio.enabled} onSwitch={radio.playSwitch} />
          </div>
          <RadioPowerButton enabled={radio.enabled} onToggle={radio.toggleRadio} />
        </div>
      </main>
    </div>
  );
};

export default Index;
