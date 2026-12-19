import { useEffect, useRef, useState } from "react";
import switchSound from "@/assets/radio-switch.aac";
import { RADIO_MEDIA } from "@/lib/radio-media";

type Voice = { source: AudioBufferSourceNode; gain: GainNode };

/**
 * Общая громкость эфира: все записи (песни и шум настройки) приводятся
 * к одному среднему уровню, поэтому звучат одинаково при одной громкости телефона.
 */
const TARGET_RMS = 0.18;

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
  const headroom = 0.85 / peak;

  return Math.min(Math.max(Math.min(TARGET_RMS / rms, headroom), 0.25), 4);
};

/** Запись с выровненной громкостью. */
type Clip = { buffer: AudioBuffer; gain: number };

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

/**
 * Звук радио: шум настройки при переключении (отдельный файл) и эфир —
 * случайная песня из медиатеки со случайного места, которая играет,
 * пока не доиграет или пока не переключат станцию.
 * Громкость общая для всех записей, а общий уровень — на телефоне.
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

  const songBufferRef = useRef<({ url: string } & Clip) | null>(null);
  const lastSongRef = useRef<string | null>(null);

  // Прогрев на старте: контекст создаётся «спящим» (без жеста он всё равно не запустится),
  // а звук переключения и одна случайная песня заранее декодируются —
  // чтобы первый тап звучал без задержки
  useEffect(() => {
    const id = window.setTimeout(() => {
      const ctx = ensureContext();
      if (!ctx) return;

      void loadSwitchBuffer();
      if (RADIO_MEDIA.length > 0) {
        void loadSongBuffer(RADIO_MEDIA[Math.floor(Math.random() * RADIO_MEDIA.length)]);
      }
    }, 250);

    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      void ctxRef.current?.close();
      ctxRef.current = null;
    },
    [],
  );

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

  /** Быстро гасит всё звучащее (при новом переключении или выключении радио). */
  const silenceVoices = () => {
    generationRef.current += 1;

    const ctx = ctxRef.current;
    if (!ctx || voicesRef.current.length === 0) return;

    const now = ctx.currentTime;

    voicesRef.current.forEach(({ source, gain }) => {
      const param = gain.gain;
      if (typeof param.cancelAndHoldAtTime === "function") {
        param.cancelAndHoldAtTime(now);
      } else {
        param.cancelScheduledValues(now);
      }
      param.linearRampToValueAtTime(0, now + 0.15);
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

  const loadSongBuffer = async (url: string) => {
    const cached = songBufferRef.current;
    if (cached?.url === url) return cached;

    const ctx = ensureContext();
    if (!ctx) return null;

    try {
      const response = await fetch(url);
      const data = await response.arrayBuffer();
      const buffer = await ctx.decodeAudioData(data);

      // В памяти держим только одну песню: записи могут быть длинными
      const clip = { url, buffer, gain: measureGain(buffer) };
      songBufferRef.current = clip;
      return clip;
    } catch {
      return null;
    }
  };

  const pickSong = () => {
    // Если какая-то песня уже декодирована и это не та, что играла прошлой, —
    // берём её: старт без задержки на загрузку и декодирование
    const cachedUrl = songBufferRef.current?.url;
    if (cachedUrl && cachedUrl !== lastSongRef.current) {
      lastSongRef.current = cachedUrl;
      return cachedUrl;
    }

    let url = RADIO_MEDIA[Math.floor(Math.random() * RADIO_MEDIA.length)];

    if (RADIO_MEDIA.length > 1 && url === lastSongRef.current) {
      const others = RADIO_MEDIA.filter((item) => item !== url);
      url = others[Math.floor(Math.random() * others.length)];
    }

    lastSongRef.current = url;
    return url;
  };

  /** Ставит случайную песню со случайного места и по окончании включает следующую. */
  const startSong = async (ctx: AudioContext, at: number, generation: number) => {
    if (RADIO_MEDIA.length === 0) return;

    // Файл может не декодироваться (битый или экзотический формат) — тогда
    // молча пробуем следующий, чтобы эфир не пропадал
    let clip: Clip | null = null;

    for (let attempt = 0; attempt < RADIO_MEDIA.length; attempt++) {
      const candidate = pickSong();
      const loaded = await loadSongBuffer(candidate);
      if (generation !== generationRef.current) return;
      if (loaded) {
        clip = loaded;
        break;
      }
    }

    if (!clip) return;

    const { buffer, gain } = clip;

    // Случайное место начала; остаток записи играет до конца
    const maxOffset = Math.max(0, buffer.duration - 2);
    const offset = Math.random() * maxOffset;
    const remaining = Math.max(0.5, buffer.duration - offset);

    const voice = startVoice(ctx, buffer, {
      at,
      offset,
      duration: remaining,
      fadeIn: 0.3,
      fadeOut: Math.min(1, remaining * 0.15),
      volume: gain,
    });

    voice.source.addEventListener(
      "ended",
      () => {
        if (generation !== generationRef.current || !enabledRef.current) return;
        void startSong(ctx, ctx.currentTime + 0.05, generation);
      },
      { once: true },
    );
  };

  /**
   * Переключение станции: шум настройки длится ровно столько, сколько едет стрелка,
   * а с её остановкой начинается эфир — случайная песня со случайного места.
   */
  const playSwitch = (travelMs: number) => {
    if (!enabledRef.current) return;

    void (async () => {
      const ctx = ensureContext();
      if (!ctx) return;
      if (ctx.state === "suspended") void ctx.resume();

      silenceVoices();
      const generation = generationRef.current;
      const startedAt = ctx.currentTime;
      const travel = Math.max(0.3, travelMs / 1000);

      // 1. Шум настройки — отдельный файл переключения, со случайного места
      const switchClip = await loadSwitchBuffer();
      if (switchClip) {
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
          volume: switchClip.gain,
        });
      }

      // 2. Эфир: играет дальше, пока не доиграет или пока не переключат станцию
      void startSong(ctx, startedAt + travel, generation);
    })();
  };

  /** Включение/выключение радио: при выключении всё гаснет, при включении экран прогревается. */
  const toggleRadio = () => {
    const next = !enabledRef.current;
    enabledRef.current = next;
    setEnabled(next);

    if (!next) {
      silenceVoices();
      return;
    }

    // Звук будится прямо в ответ на нажатие (иначе браузер его не пустит),
    // а настройка и эфир стартуют после прогрева экрана — их запускает счётчик
    const ctx = ensureContext();
    if (ctx && ctx.state === "suspended") void ctx.resume();
  };

  return { playSwitch, enabled, toggleRadio };
};
