import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import frostBackdrop from "@/assets/frost/frost-backdrop.jpg";
import { CountdownTimer } from "@/components/CountdownTimer";
import { GreetingVideo } from "@/components/GreetingVideo";
import { IllustrationSlideshow } from "@/components/IllustrationSlideshow";
import { NewYearClock } from "@/components/NewYearClock";
import { RadioIdle } from "@/components/RadioIdle";
import { RadioPowerButton } from "@/components/RadioControls";
import { Snowfall } from "@/components/Snowfall";
import { useCountdown } from "@/hooks/use-countdown";
import { useRadioSound } from "@/hooks/use-radio-sound";
import {
  TEST_SECONDS,
  getStoredTestSeconds,
  setStoredTestSeconds,
} from "@/lib/demo-time";
import { GREETING_VIDEO } from "@/lib/greeting-video";
import { isGreetingSeen, markGreetingSeen } from "@/lib/greeting-seen";
import { scheduleNewYearNotification } from "@/lib/notify-new-year";
import { cn } from "@/lib/utils";

/**
 * Что происходит на экране:
 * отсчёт → часы → пауза после боя → белое → видео из белого → белое → радио без отсчёта.
 */
type Phase = "idle" | "pause" | "cover" | "video" | "after-cover" | "after";

/** Пауза после удара полуночи, прежде чем экран уйдёт в белое. */
const PAUSE_MS = 1600;
/** Экран уходит в белое перед видео. */
const COVER_MS = 1000;
/** Сколько ждать, пока белое растает, прежде чем включить радио. */
const RADIO_ON_DELAY_MS = 1600;

const Index = () => {
  const countdown = useCountdown();
  const radio = useRadioSound();
  const [clockActive, setClockActive] = useState(false);
  const [titleVisible, setTitleVisible] = useState(true);
  // Если Новый год уже наступил, приложение показывает поздравление — но только
  // при первом запуске: дальше сразу открытка с радио. Отсчёта до следующего года нет
  const [phase, setPhase] = useState<Phase>(() => {
    if (countdown.msLeft > 0) return "idle";

    if (GREETING_VIDEO && !isGreetingSeen(countdown.targetYear)) return "video";

    return "after";
  });
  const [testOpen, setTestOpen] = useState(false);
  const [testActive, setTestActive] = useState(() => getStoredTestSeconds() !== null);
  const yearTapsRef = useRef(0);
  const yearTapTimerRef = useRef<number | null>(null);
  const { fadeOut } = radio;
  const frostRef = useRef<HTMLImageElement | null>(null);
  const radioAutoDoneRef = useRef(false);
  const radioEnabledRef = useRef(radio.enabled);
  radioEnabledRef.current = radio.enabled;

  // Потайной вход в тестовый режим: семь быстрых тапов по году
  const handleYearTap = () => {
    yearTapsRef.current += 1;

    if (yearTapTimerRef.current) window.clearTimeout(yearTapTimerRef.current);

    if (yearTapsRef.current >= 7) {
      yearTapsRef.current = 0;
      setTestActive(getStoredTestSeconds() !== null);
      setTestOpen(true);
      return;
    }

    yearTapTimerRef.current = window.setTimeout(() => {
      yearTapsRef.current = 0;
    }, 1500);
  };

  const enableTestMode = () => {
    setStoredTestSeconds(TEST_SECONDS);
    window.location.reload();
  };

  const disableTestMode = () => {
    setStoredTestSeconds(null);
    window.location.reload();
  };

  // Только книжная ориентация: на всякий случай просим систему не поворачивать экран
  useEffect(() => {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (value: string) => Promise<void>;
    };

    void orientation?.lock?.("portrait").catch(() => undefined);
  }, []);

  // Пока приложение открыто, экран не гаснет
  useEffect(() => {
    type WakeLock = { release: () => Promise<void> };
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<WakeLock> };
    };

    let sentinel: WakeLock | null = null;

    const request = async () => {
      try {
        if (!nav.wakeLock || document.hidden) return;
        sentinel = await nav.wakeLock.request("screen");
      } catch {
        // Не получилось — не страшно
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        void sentinel?.release().catch(() => undefined);
        sentinel = null;
      } else {
        void request();
      }
    };

    void request();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      void sentinel?.release().catch(() => undefined);
    };
  }, []);

  // Свернули приложение — замораживаем все анимации, вернулись — они продолжаются
  useEffect(() => {
    const sync = () => document.documentElement.classList.toggle("app-paused", document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);

    return () => {
      document.removeEventListener("visibilitychange", sync);
      document.documentElement.classList.remove("app-paused");
    };
  }, []);

  // Уведомление в шторке за 2 минуты до Нового года
  useEffect(() => {
    void scheduleNewYearNotification();
  }, []);

  // Морозные узоры держим уже раскодированными, чтобы появлялись сразу рисунком, а не синим пятном
  useEffect(() => {
    const image = frostRef.current;
    if (!image) return;

    void image.decode?.().catch(() => undefined);
  }, []);

  // Выходит финальная открытка — радио плавно затихает
  useEffect(() => {
    if (clockActive) fadeOut();
  }, [clockActive, fadeOut]);

  // Поздравление закончилось — радио включается само ровно один раз, когда белое растаяло
  useEffect(() => {
    if (phase !== "after") {
      radioAutoDoneRef.current = false;
      return;
    }

    if (radioAutoDoneRef.current) return;

    const id = window.setTimeout(() => {
      radioAutoDoneRef.current = true;
      if (!radioEnabledRef.current) radio.toggleRadio();
    }, RADIO_ON_DELAY_MS);

    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Надпись «С Новым Годом!» проступает уже поверх часов, медленно
  useEffect(() => {
    if (!clockActive) {
      setTitleVisible(true);
      return;
    }

    setTitleVisible(false);
    const id = window.setTimeout(() => setTitleVisible(true), 4500);

    return () => window.clearTimeout(id);
  }, [clockActive]);

  // Полночь: часы отбили — короткая пауза, потом уходим в белое
  useEffect(() => {
    const onMidnight = () => setPhase("pause");

    window.addEventListener("midnight", onMidnight);
    return () => window.removeEventListener("midnight", onMidnight);
  }, []);

  // Поздравление пошло — запоминаем, что оно уже показано (в тестовом режиме не запоминаем)
  useEffect(() => {
    if (phase !== "video" || !countdown.isLive) return;

    markGreetingSeen(countdown.targetYear);
  }, [phase, countdown.isLive, countdown.targetYear]);

  // Переходы между состояниями по таймерам
  useEffect(() => {
    if (phase === "pause") {
      const id = window.setTimeout(
        () => setPhase(GREETING_VIDEO ? "cover" : "after-cover"),
        PAUSE_MS,
      );
      return () => window.clearTimeout(id);
    }

    if (phase === "cover") {
      const id = window.setTimeout(() => setPhase("video"), COVER_MS);
      return () => window.clearTimeout(id);
    }

    // Экран уже закрыт видео или белым — только теперь возвращаем обычный вид надписи
    if (phase === "video") {
      setClockActive(false);
      return;
    }

    // Видео само уходит в белое — сразу подхватываем этот белый и плавно его растворяем
    if (phase === "after-cover") {
      setClockActive(false);
      const id = window.setTimeout(() => setPhase("after"), 120);
      return () => window.clearTimeout(id);
    }
  }, [phase]);

  const replayGreeting = () => {
    if (!GREETING_VIDEO) return;

    // Повтор — радио затихает быстро, чтобы не мешать звуку видео
    fadeOut(600);
    setPhase("video");
  };

  const celebrate = phase === "after";
  const clockMounted = phase === "idle" || phase === "pause" || phase === "cover";
  const videoMounted = Boolean(GREETING_VIDEO) && phase === "video";

  const whiteClass =
    phase === "cover"
      ? "opacity-100 duration-[1000ms] ease-in"
      : phase === "video"
        ? "opacity-0 duration-[1200ms] ease-out"
        : phase === "after-cover"
          ? "opacity-100 duration-0"
          : phase === "after"
            ? "opacity-0 duration-[1800ms] ease-out"
            : "opacity-0 duration-700";

  return (
    <div className="relative h-full w-full overflow-hidden font-display antialiased">
      {/* Иллюстрации как обои: на весь экран, под текстом */}
      <IllustrationSlideshow className="absolute inset-0" />

      {/* Затемнение сверху и снизу, чтобы текст читался поверх рисунка */}
      <div
        aria-hidden="true"
        className="intro-tone pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(18,10,8,0.66)_0%,rgba(18,10,8,0.14)_26%,rgba(18,10,8,0)_46%,rgba(18,10,8,0.22)_64%,rgba(18,10,8,0.6)_84%,rgba(18,10,8,0.86)_100%)]"
      />
      {/* Медленный полупрозрачный снег */}
      <Snowfall />

      <div
        aria-hidden="true"
        className="paper-grain intro-grain pointer-events-none absolute inset-0 z-20"
      />

      {/* Часы, отбивающие Новый год */}
      {clockMounted && (
        <NewYearClock
          targetEpoch={countdown.targetEpoch}
          msLeft={countdown.msLeft}
          onActiveChange={setClockActive}
        />
      )}

      <main className="relative z-30 flex h-full flex-col items-center justify-between px-6 pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))] pt-[calc(2.5rem+env(safe-area-inset-top,0px))] text-center sm:px-10 sm:pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))] sm:pt-[calc(3.5rem+env(safe-area-inset-top,0px))]">
        <div
          className={cn(
            "mt-10 transition-opacity sm:mt-16",
            titleVisible ? "opacity-100" : "opacity-0",
          )}
          style={{
            transitionDuration: titleVisible ? "3000ms" : "300ms",
            transitionTimingFunction: "ease-out",
          }}
        >
          <div
            className="rise flex flex-col items-center gap-1 sm:gap-2"
            style={{ animationDelay: "450ms" }}
          >
            <h1
              className={cn(
                "origin-bottom scale-y-[1.18] text-balance text-[clamp(3.1rem,10.4vw,6.4rem)] leading-[1.08] transition-colors duration-700",
                clockActive
                  ? "text-crimson [text-shadow:0_0_20px_hsl(39_63%_94%_/_0.95),0_0_48px_hsl(42_85%_80%_/_0.7)]"
                  : "text-glow text-paper",
              )}
            >
              С Новым Годом!
            </h1>
            {!clockActive && (
              <p
                onClick={handleYearTap}
                className="text-glow select-none text-[clamp(2.15rem,6.2vw,3.8rem)] leading-none text-gold-soft [-webkit-tap-highlight-color:transparent]"
              >
                {countdown.targetYear}
              </p>
            )}
          </div>
        </div>

        {celebrate ? (
          <div className="flex w-full items-center justify-center gap-3 sm:gap-5">
            {/* Пустое место слева — ровно под ширину кнопки питания, чтобы экран стоял по центру */}
            <span aria-hidden="true" className="w-5 shrink-0 sm:w-6" />
            <RadioIdle
              enabled={radio.enabled}
              onEnable={radio.playSwitch}
              onToggle={radio.toggleRadio}
            />
            <RadioPowerButton
              enabled={radio.enabled}
              onToggle={radio.toggleRadio}
              withCounterOffset={false}
            />
          </div>
        ) : (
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
        )}
      </main>

      {/* Кнопка повтора поздравления — в правом верхнем углу */}
      {celebrate && GREETING_VIDEO && (
        <button
          type="button"
          onClick={replayGreeting}
          aria-label="Показать поздравление ещё раз"
          className="absolute right-3.5 top-[calc(0.85rem+env(safe-area-inset-top,0px))] z-40 flex h-9 w-9 items-center justify-center rounded-full border border-gold-soft/30 bg-paper/[0.05] text-gold-soft/70 backdrop-blur-md transition active:scale-95 [-webkit-tap-highlight-color:transparent] sm:right-5 sm:top-[calc(1.1rem+env(safe-area-inset-top,0px))] sm:h-10 sm:w-10"
        >
          <RotateCcw className="h-4 w-4 sm:h-[1.1rem] sm:w-[1.1rem]" strokeWidth={1.8} />
        </button>
      )}

      {/* На финальной открытке год переезжает вниз, к подножию картинки */}
      {clockActive && titleVisible && (
        <p
          onClick={handleYearTap}
          className="absolute inset-x-0 bottom-[calc(6.5rem+env(safe-area-inset-bottom,0px))] z-40 select-none text-center font-display text-[clamp(3.6rem,15vw,8rem)] leading-none text-crimson [-webkit-tap-highlight-color:transparent] [text-shadow:0_0_22px_hsl(39_63%_94%_/_0.95),0_0_54px_hsl(42_85%_80%_/_0.75),0_6px_20px_hsl(20_40%_20%_/_0.3)]"
          style={{ animation: "dyad-fade-in 3s ease-out both" }}
        >
        {countdown.targetYear}
      </p>
      )}

      {/* Морозная подложка под видео: всегда наготове, появляется сразу узорами */}
      <img
        ref={frostRef}
        src={frostBackdrop}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="sync"
        className={cn(
          "pointer-events-none absolute inset-0 z-[55] h-full w-full object-cover",
          videoMounted ? "visible" : "invisible",
        )}
      />

      {/* Видео поздравления: всегда наготове, появляется из белого и уходит в белое */}
      {GREETING_VIDEO && (
        <GreetingVideo
          src={GREETING_VIDEO}
          visible={videoMounted}
          onEnded={() => setPhase("after-cover")}
        />
      )}

      {/* Чистое белое полотно для переходов */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 z-[70] bg-white transition-opacity",
          whiteClass,
        )}
      />

      {/* Потайная панель тестового режима */}
      {testOpen && (
        <div
          className="absolute inset-0 z-[90] flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm"
          onClick={() => setTestOpen(false)}
        >
          <div
            className="w-full max-w-xs rounded-2xl border border-gold-soft/40 bg-[hsl(20_35%_12%)] p-5 text-center font-counter text-paper shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="text-[0.7rem] uppercase tracking-[0.25em] text-gold-soft/80">
              Тестовый режим
            </p>
            <p className="mt-2 text-sm text-paper/80">
              {testActive
                ? "Включён: за 3 минуты до Нового года"
                : "Выключен: идёт настоящее время"}
            </p>
            <div className="mt-4 flex flex-col gap-2">
              {testActive ? (
                <button
                  type="button"
                  onClick={disableTestMode}
                  className="rounded-xl bg-crimson px-4 py-3 text-sm text-paper transition active:scale-[0.98]"
                >
                  Выключить тестовый режим
                </button>
              ) : (
                <button
                  type="button"
                  onClick={enableTestMode}
                  className="rounded-xl bg-crimson px-4 py-3 text-sm text-paper transition active:scale-[0.98]"
                >
                  Включить: за 3 минуты до Нового года
                </button>
              )}
              <button
                type="button"
                onClick={() => setTestOpen(false)}
                className="rounded-xl border border-gold-soft/30 px-4 py-2.5 text-sm text-gold-soft transition active:scale-[0.98]"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Index;
