import { useEffect, useRef, useState } from "react";
import switchSound from "@/assets/audio/radio-switch.aac";
import { RADIO_MEDIA, isStory } from "@/lib/radio-media";

type Voice = { source: AudioBufferSourceNode; gain: GainNode };

/** Где остановилась сказка (в секундах). */
const STORY_PROGRESS_KEY = "radio:story-progress";

const readStoryProgress = () => {
  try {
    const value = Number(window.localStorage.getItem(STORY_PROGRESS_KEY));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
};

const writeStoryProgress = (seconds: number) => {
  try {
    window.localStorage.setItem(STORY_PROGRESS_KEY, String(Math.max(0, seconds)));
  } catch {
    // Хранилище недоступно — просто не запоминаем место
  }
};

/** Общий средний уровень эфира: все записи звучат одинаково при одной громкости телефона. */
const TARGET_RMS = 0.085;

/** Как часто подстраиваем громкость играющей песни. */
const LEVEL_TICK_MS = 250;

/** Сколько секунд длится плавное появление песни. */
const FADE_IN = 0.4;

/** Сколько секунд гаснет эфир при выключении или переключении. */
const STOP_FADE = 0.15;

/** Во сколько раз нужно подкрутить запись, чтобы её средний уровень стал TARGET_RMS. */
const measureGain = (buffer: AudioBuffer) => {
  const channels = Math.min(buffer.numberOfChannels, 2);
  let sum = 0;
  let peak = 0;
  let count = 0;

  // Каждый 8-й отсчёт: для оценки громкости этого достаточно
  const stride = 8;

  for (let channel = 0; channel < channels; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i += stride) {
      const value = data[i];
      sum += value * value;
      const abs = Math.abs(value);
      if (abs > peak) peak = abs;
      count++;
    }
  }

  const rms = count > 0 ? Math.sqrt(sum / count) : 0;
  if (rms === 0 || peak === 0) return 1;

  // Не даём пикам уйти в перегруз (с запасом на всплески между отсчётами)
  const headroom = 0.7 / peak;

  return Math.min(Math.max(Math.min(TARGET_RMS / rms, headroom), 0.25), 4);
};

/** Запись с выровненной громкостью. */
type Clip = { buffer: AudioBuffer; gain: number };

/** Короткая тишина в data-URI: ею «будим» звук в ответ на нажатие. */
let silentWavUrl: string | null = null;

const getSilentWavUrl = () => {
  if (silentWavUrl) return silentWavUrl;

  const sampleRate = 8000;
  const samples = Math.floor(sampleRate * 0.06);
  const buffer = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(buffer);

  const writeText = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };

  writeText(0, "RIFF");
  view.setUint32(4, 36 + samples * 2, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, samples * 2, true);

  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);

  silentWavUrl = `data:audio/wav;base64,${btoa(binary)}`;

  return silentWavUrl;
};

type VoiceOptions = {
  /** Абсолютное время старта в секундах аудио-контекста. */
  at?: number;
  /** С какого места файла играть. */
  offset?: number;
  /** Сколько секунд звучать. */
  duration: number;
  fadeIn?: number;
  fadeOut?: number;
  volume?: number;
  rate?: number;
};

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * Звук радио: шум настройки при переключении (отдельный файл) и эфир — случайная
 * песня из медиатеки со случайного места, которая играет, пока не доиграет или
 * пока не переключат станцию. Песни не декодируются целиком: их потоково отдаёт
 * один аудиоэлемент, а громкость подстраивается на ходу по замеру уровня.
 */
export const useRadioSound = () => {
  const [enabled, setEnabled] = useState(false);

  const enabledRef = useRef(false);

  const ctxRef = useRef<AudioContext | null>(null);
  const voicesRef = useRef<Voice[]>([]);
  const generationRef = useRef(0);

  const switchBufferRef = useRef<Clip | null>(null);
  const switchDecodingRef = useRef<Promise<Clip | null> | null>(null);
  const lastSwitchOffsetRef = useRef(0);

  const elementRef = useRef<HTMLAudioElement | null>(null);
  const compressorRef = useRef<DynamicsCompressorNode | null>(null);
  const songGainRef = useRef<GainNode | null>(null);
  const routingFailedRef = useRef(false);

  const songTokenRef = useRef(0);
  const levelTimerRef = useRef<number | null>(null);
  const fadingTailRef = useRef(false);
  const songGainsRef = useRef(new Map<string, number>());
  const songGainJobsRef = useRef(new Map<string, Promise<number | null>>());
  const lastSongRef = useRef<string | null>(null);
  const cancelLoadRef = useRef<(() => void) | null>(null);
  const playingSongRef = useRef(false);
  const unlockedRef = useRef(false);

  const currentUrlRef = useRef<string | null>(null);
  const storyTimerRef = useRef<number | null>(null);

  // Прогрев на старте: контекст создаётся «спящим» (без жеста он всё равно не запустится),
  // а звук переключения заранее декодируется — чтобы первый тап звучал без задержки
  useEffect(() => {
    const id = window.setTimeout(() => {
      const ctx = ensureContext();
      if (!ctx) return;

      void loadSwitchBuffer();
    }, 250);

    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      stopLeveling();
      stopStoryTimer();
      cancelLoadRef.current?.();
      saveStoryProgress();
      elementRef.current?.pause();
      void ctxRef.current?.close();
      ctxRef.current = null;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // Свернули приложение или закрыли страницу — запоминаем, где остановилась сказка
  useEffect(() => {
    const saveOnLeave = () => {
      if (document.visibilityState === "hidden") saveStoryProgress();
    };

    window.addEventListener("pagehide", saveStoryProgress);
    document.addEventListener("visibilitychange", saveOnLeave);

    return () => {
      window.removeEventListener("pagehide", saveStoryProgress);
      document.removeEventListener("visibilitychange", saveOnLeave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ensureContext = () => {
    if (ctxRef.current) return ctxRef.current;

    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;

    const ctx = new Ctor();

    ctxRef.current = ctx;
    return ctx;
  };

  /** Снимает запланированное будущее поведение параметра, оставляя его на текущем значении. */
  const holdParam = (param: AudioParam, now: number) => {
    if (typeof param.cancelAndHoldAtTime === "function") {
      param.cancelAndHoldAtTime(now);
    } else {
      param.cancelScheduledValues(now);
    }
  };

  /** Один аудиоэлемент для песен: он же врезан в анализатор и общий регулятор громкости. */
  const ensureAudio = () => {
    const ctx = ensureContext();
    if (!ctx) return null;

    const existing = elementRef.current;
    if (existing) return { ctx, element: existing };

    const element = new Audio();
    element.preload = "auto";
    element.volume = 1;

    // Доиграла — сразу ставим следующую, если радио всё ещё включено
    element.addEventListener("ended", () => {
      if (!playingSongRef.current || !enabledRef.current) return;
      const activeCtx = ctxRef.current;
      if (!activeCtx) return;

      // Сказка доиграла до конца — в следующий раз начнём её сначала
      const url = currentUrlRef.current;
      if (url && isStory(url)) writeStoryProgress(0);

      void startSong(activeCtx);
    });

    elementRef.current = element;

    try {
      const source = ctx.createMediaElementSource(element);

      // Мягко поджимаем громкие пики: у голосовых записей они намного выше
      // среднего уровня, и без этого тихую сказку не поднять до уровня музыки
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 12;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.25;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(compressor);
      compressor.connect(gain);
      gain.connect(ctx.destination);

      compressorRef.current = compressor;
      songGainRef.current = gain;
    } catch {
      // Браузер не дал врезаться в звук элемента — играем напрямую, без выравнивания
      routingFailedRef.current = true;
    }

    return { ctx, element };
  };

  /** Быстро гасит всё звучащее (шум настройки при новом переключении или выключении). */
  const silenceVoices = () => {
    generationRef.current += 1;

    const ctx = ctxRef.current;
    if (!ctx || voicesRef.current.length === 0) return;

    const now = ctx.currentTime;

    voicesRef.current.forEach(({ source, gain }) => {
      holdParam(gain.gain, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.15);
      source.stop(now + 0.18);
    });
  };

  const startVoice = (ctx: AudioContext, buffer: AudioBuffer, options: VoiceOptions) => {
    const now = ctx.currentTime;
    const startAt = Math.max(now, options.at ?? now);
    const duration = Math.max(0.05, options.duration);
    const endAt = startAt + duration;
    const level = options.volume ?? 1;
    const attack = Math.min(options.fadeIn ?? 0.01, duration * 0.5);
    const release = Math.min(options.fadeOut ?? 0.2, duration * 0.5);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    if (options.rate && options.rate !== 1) source.playbackRate.value = options.rate;

    const gain = ctx.createGain();
    source.connect(gain).connect(ctx.destination);

    gain.gain.setValueAtTime(0, startAt);
    gain.gain.linearRampToValueAtTime(level, startAt + attack);
    gain.gain.setValueAtTime(level, Math.max(startAt + attack, endAt - release));
    gain.gain.linearRampToValueAtTime(0, endAt);

    source.start(startAt, Math.max(0, options.offset ?? 0));
    source.stop(endAt);

    const voice: Voice = { source, gain };
    voicesRef.current.push(voice);

    source.onended = () => {
      voicesRef.current = voicesRef.current.filter((item) => item !== voice);
      source.disconnect();
      gain.disconnect();
    };

    return voice;
  };

  const loadSwitchBuffer = async () => {
    if (switchBufferRef.current) return switchBufferRef.current;

    const ctx = ensureContext();
    if (!ctx) return null;

    if (!switchDecodingRef.current) {
      switchDecodingRef.current = (async () => {
        try {
          const response = await fetch(switchSound);
          const data = await response.arrayBuffer();
          const buffer = await ctx.decodeAudioData(data);

          switchBufferRef.current = { buffer, gain: measureGain(buffer) };
        } catch {
          switchBufferRef.current = null;
        }

        return switchBufferRef.current;
      })();
    }

    return switchDecodingRef.current;
  };

  const pickSong = () => {
    let url = RADIO_MEDIA[Math.floor(Math.random() * RADIO_MEDIA.length)];

    if (RADIO_MEDIA.length > 1 && url === lastSongRef.current) {
      const others = RADIO_MEDIA.filter((item) => item !== url);
      url = others[Math.floor(Math.random() * others.length)];
    }

    lastSongRef.current = url;
    return url;
  };

  const stopLeveling = () => {
    if (levelTimerRef.current === null) return;

    window.clearInterval(levelTimerRef.current);
    levelTimerRef.current = null;
  };

  const stopStoryTimer = () => {
    if (storyTimerRef.current === null) return;

    window.clearInterval(storyTimerRef.current);
    storyTimerRef.current = null;
  };

  /** Запоминает место сказки, если она сейчас загружена. */
  const saveStoryProgress = () => {
    const url = currentUrlRef.current;
    const element = elementRef.current;
    if (!url || !element || !isStory(url)) return;

    writeStoryProgress(element.currentTime);
  };

  /** Пока сказка играет, раз в пару секунд записываем её место. */
  const startStoryTimer = (element: HTMLAudioElement) => {
    stopStoryTimer();

    storyTimerRef.current = window.setInterval(() => {
      writeStoryProgress(element.currentTime);
    }, 1000);
  };

  /** Меряет запись целиком (один раз на файл) и возвращает постоянную поправку громкости. */
  const getSongGain = (url: string): Promise<number | null> => {
    const cached = songGainsRef.current.get(url);
    if (cached !== undefined) return Promise.resolve(cached);

    const existing = songGainJobsRef.current.get(url);
    if (existing) return existing;

    const ctx = ensureContext();
    if (!ctx) return Promise.resolve(null);

    const job = (async () => {
      try {
        const response = await fetch(url);
        const data = await response.arrayBuffer();
        const buffer = await ctx.decodeAudioData(data);
        const gain = measureGain(buffer);
        songGainsRef.current.set(url, gain);
        return gain;
      } catch {
        return null;
      } finally {
        songGainJobsRef.current.delete(url);
      }
    })();

    songGainJobsRef.current.set(url, job);
    return job;
  };

  /** Плавно гасит песню только к самому концу записи; громкость по ходу не трогаем. */
  const startLeveling = (ctx: AudioContext, element: HTMLAudioElement, token: number) => {
    stopLeveling();

    const gain = songGainRef.current;
    if (!gain) return;

    fadingTailRef.current = false;

    levelTimerRef.current = window.setInterval(() => {
      if (token !== songTokenRef.current || fadingTailRef.current) return;

      const duration = element.duration;
      if (!Number.isFinite(duration) || duration <= 0) return;

      const remaining = duration - element.currentTime;
      const tail = Math.min(1.2, duration * 0.15);

      if (remaining > 0.02 && remaining <= tail) {
        const now = ctx.currentTime;
        holdParam(gain.gain, now);
        gain.gain.linearRampToValueAtTime(0, now + remaining);
        fadingTailRef.current = true;
      }
    }, LEVEL_TICK_MS);
  };

  /** Ставит запись на нужное место и ждёт, пока перемотка действительно случится. */
  const seekTo = (element: HTMLAudioElement, seconds: number) =>
    new Promise<void>((resolve) => {
      if (Math.abs(element.currentTime - seconds) < 0.3) {
        resolve();
        return;
      }

      let settled = false;

      const finish = () => {
        if (settled) return;
        settled = true;
        element.removeEventListener("seeked", finish);
        window.clearTimeout(timer);
        resolve();
      };

      const timer = window.setTimeout(finish, 900);

      element.addEventListener("seeked", finish);

      try {
        element.currentTime = seconds;
      } catch {
        finish();
      }
    });

  /** Грузит файл в элемент и ждёт, пока станут известны его длина и готовность. */
  const loadOnElement = (element: HTMLAudioElement, url: string, token: number) =>
    new Promise<boolean>((resolve) => {
      let settled = false;

      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        element.removeEventListener("loadedmetadata", onReady);
        element.removeEventListener("error", onError);
        if (cancelLoadRef.current === cancel) cancelLoadRef.current = null;
        resolve(ok && token === songTokenRef.current);
      };

      const onReady = () => {
        const duration = element.duration;
        finish(Number.isFinite(duration) && duration > 0);
      };

      const onError = () => finish(false);
      const cancel = () => finish(false);

      cancelLoadRef.current = cancel;

      element.addEventListener("loadedmetadata", onReady);
      element.addEventListener("error", onError);

      element.src = url;
      element.load();
    });

  /** Ставит случайную песню со случайного места; по окончании включает следующую. */
  const startSong = async (ctx: AudioContext, at = 0) => {
    if (RADIO_MEDIA.length === 0) return;

    const audio = ensureAudio();
    if (!audio) return;

    const { element } = audio;
    const token = ++songTokenRef.current;
    playingSongRef.current = false;
    currentUrlRef.current = null;
    stopLeveling();
    stopStoryTimer();

    // Файл может не читаться (битый или экзотический формат) — молча пробуем следующий
    for (let attempt = 0; attempt < RADIO_MEDIA.length; attempt++) {
      const url = pickSong();
      const ready = await loadOnElement(element, url, token);
      if (token !== songTokenRef.current) return;
      if (!ready) continue;

      const story = isStory(url);
      const duration = element.duration;
      let startAt: number;

      // У сказки (запись голоса) пики намного выше среднего уровня, поэтому
      // поджимаем их плотнее — иначе она звучит тише музыки
      const compressor = compressorRef.current;
      if (compressor) {
        compressor.threshold.value = story ? -18 : -12;
        compressor.knee.value = 10;
        compressor.ratio.value = story ? 4 : 3;
      }

      if (story) {
        // Сказка играет с продолжения: с места, где остановилась в прошлый раз
        const saved = readStoryProgress();
        startAt = saved > 0 && saved < duration - 3 ? saved : 0;
      } else {
        // Остальные записи — со случайного места
        startAt = Math.random() * Math.max(0, duration - 2);
      }

      try {
        element.currentTime = startAt;
      } catch {
        element.currentTime = 0;
      }

      // Ждём конца хода стрелки, если песню поставили заранее
      const delay = (at - ctx.currentTime) * 1000;
      if (delay > 10) await wait(delay);
      if (token !== songTokenRef.current) return;

      // Перемотку браузер иногда отбрасывает, если файл ещё не догружен — повторяем и ждём
      if (startAt > 0.5) await seekTo(element, startAt);
      if (token !== songTokenRef.current) return;

      try {
        await element.play();
      } catch {
        // Браузер не пустил звук — попробуем со следующей песней
        continue;
      }

      if (token !== songTokenRef.current) return;

      // Если воспроизведение всё же началось с начала — перематываем ещё раз
      if (startAt > 0.5 && element.currentTime < startAt - 1.5) {
        await seekTo(element, startAt);
        if (token !== songTokenRef.current) return;
      }

      currentUrlRef.current = url;
      playingSongRef.current = true;
      if (story) startStoryTimer(element);
      else stopStoryTimer();

      const gain = songGainRef.current;
      const known = songGainsRef.current.get(url);

      if (gain) {
        const now = ctx.currentTime;
        holdParam(gain.gain, now);
        gain.gain.setValueAtTime(0, now);
        // Пока запись меряется — играем на среднем уровне, потом ставим её постоянную громкость
        gain.gain.linearRampToValueAtTime(known ?? 0.7, now + FADE_IN);
      }

      if (known === undefined) {
        void getSongGain(url).then((measured) => {
          if (measured === null || token !== songTokenRef.current) return;

          const songGain = songGainRef.current;
          const activeCtx = ctxRef.current;
          if (!songGain || !activeCtx) return;

          const now = activeCtx.currentTime;
          holdParam(songGain.gain, now);
          songGain.gain.setTargetAtTime(measured, now, 0.25);
        });
      }

      startLeveling(ctx, element, token);

      return;
    }
  };

  /** Гасит эфир: через мгновение элемент останавливается, если его не перехватили. */
  const stopSong = () => {
    const token = ++songTokenRef.current;

    cancelLoadRef.current?.();
    stopLeveling();
    stopStoryTimer();
    saveStoryProgress();
    playingSongRef.current = false;

    const element = elementRef.current;
    if (!element) return;

    const ctx = ctxRef.current;
    const gain = songGainRef.current;
    if (ctx && gain) {
      const now = ctx.currentTime;
      holdParam(gain.gain, now);
      gain.gain.linearRampToValueAtTime(0, now + STOP_FADE);
    }

    if (element.paused) return;

    window.setTimeout(() => {
      if (token !== songTokenRef.current) return;
      element.pause();
    }, STOP_FADE * 1000);
  };

  /**
   * Переключение станции: шум настройки длится ровно столько, сколько едет стрелка,
   * а с её остановкой начинается эфир — случайная песня со случайного места.
   */
  const playSwitch = (travelMs: number) => {
    if (!enabledRef.current) return;

    void (async () => {
      const audio = ensureAudio();
      if (!audio) return;

      const { ctx } = audio;
      if (ctx.state === "suspended") void ctx.resume();

      silenceVoices();
      stopSong();

      const startedAt = ctx.currentTime;
      const travel = Math.max(0.3, travelMs / 1000);

      // 1. Эфир готовим сразу, но включаем ровно к остановке стрелки
      void startSong(ctx, startedAt + travel);

      // 2. Шум настройки — отдельный файл переключения, со случайного места
      const switchClip = await loadSwitchBuffer();
      if (!switchClip) return;

      const switchBuffer = switchClip.buffer;
      let offset = 0;
      let rate = 1;

      if (switchBuffer.duration > travel + 0.05) {
        const span = switchBuffer.duration - travel;
        let next = Math.random() * span;

        // Стараемся не попасть туда же, где играли в прошлый раз
        if (span > 1 && Math.abs(next - lastSwitchOffsetRef.current) < span * 0.15) {
          next = Math.random() * span;
        }

        lastSwitchOffsetRef.current = next;
        offset = next;
      } else if (switchBuffer.duration < travel - 0.05) {
        // Запись короче хода стрелки — слегка замедляем, чтобы она его заполнила
        rate = Math.max(0.5, switchBuffer.duration / travel);
      }

      startVoice(ctx, switchBuffer, {
        at: startedAt,
        offset,
        duration: travel,
        fadeIn: offset > 0 ? 0.05 : 0.004,
        fadeOut: Math.min(0.25, travel * 0.35),
        rate,
        volume: switchClip.gain * 0.7,
      });
    })();
  };

  /** Плавное выключение: эфир и шум настройки тают, затем всё замолкает. */
  const fadeOut = (fadeMs = 4500) => {
    if (!enabledRef.current) return;

    enabledRef.current = false;
    setEnabled(false);

    const token = ++songTokenRef.current;
    cancelLoadRef.current?.();
    stopLeveling();
    stopStoryTimer();
    saveStoryProgress();
    playingSongRef.current = false;

    const ctx = ctxRef.current;
    const element = elementRef.current;
    const gain = songGainRef.current;
    const seconds = Math.max(0.3, fadeMs / 1000);

    if (ctx) {
      const now = ctx.currentTime;

      if (gain) {
        // Экспоненциальное затухание: сначала громкость падает быстро, потом еле заметно
        holdParam(gain.gain, now);
        gain.gain.setTargetAtTime(0, now, seconds / 2.6);
        gain.gain.setValueAtTime(0, now + seconds);
      }

      // Если в этот момент ещё звучал шум настройки — он тоже тает
      voicesRef.current.forEach(({ source, gain: voiceGain }) => {
        holdParam(voiceGain.gain, now);
        voiceGain.gain.linearRampToValueAtTime(0, now + 1.2);
        source.stop(now + 1.25);
      });
    }

    if (element && !element.paused) {
      window.setTimeout(() => {
        if (token !== songTokenRef.current) return;
        element.pause();
      }, seconds * 1000 + 60);
    }
  };

  /** Включение/выключение радио: при выключении всё гаснет, при включении экран прогревается. */
  const toggleRadio = () => {
    const next = !enabledRef.current;
    enabledRef.current = next;
    setEnabled(next);

    if (!next) {
      silenceVoices();
      stopSong();
      return;
    }

    const audio = ensureAudio();
    if (!audio) return;

    const { ctx, element } = audio;
    if (ctx.state === "suspended") void ctx.resume();

    // Звук будится прямо в ответ на нажатие — иначе браузер не пустит его позже
    if (!unlockedRef.current) {
      unlockedRef.current = true;
      element.src = getSilentWavUrl();
      void element.play().catch(() => undefined);
    }
  };

  return { playSwitch, enabled, toggleRadio, fadeOut };
};
