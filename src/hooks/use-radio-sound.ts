import { useCallback, useEffect, useRef } from "react";
import switchSound from "@/assets/radio-switch.aac";
import { RADIO_MEDIA } from "@/lib/radio-media";

type Voice = { source: AudioBufferSourceNode; gain: GainNode };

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
 * Звук радио: при переключении станции играет шум настройки (отдельный файл),
 * а затем — случайная песня из медиатеки со случайного места.
 */
export const useRadioSound = () => {
  const ctxRef = useRef<AudioContext | null>(null);
  const voicesRef = useRef<Voice[]>([]);

  const switchRawRef = useRef<ArrayBuffer | null>(null);
  const switchBufferRef = useRef<AudioBuffer | null>(null);
  const switchDecodingRef = useRef<Promise<AudioBuffer | null> | null>(null);
  const lastSwitchOffsetRef = useRef(0);

  const songBufferRef = useRef<{ url: string; buffer: AudioBuffer } | null>(null);
  const lastSongRef = useRef<string | null>(null);

  // Звук переключения маленький — подгружаем заранее
  useEffect(() => {
    let cancelled = false;

    void fetch(switchSound)
      .then((response) => response.arrayBuffer())
      .then((data) => {
        if (!cancelled) switchRawRef.current = data;
      })
      .catch(() => {
        // без звука всё остальное продолжает работать
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () => () => {
      void ctxRef.current?.close();
      ctxRef.current = null;
    },
    [],
  );

  const ensureContext = useCallback(() => {
    if (ctxRef.current) return ctxRef.current;

    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;

    ctxRef.current = new Ctor();
    return ctxRef.current;
  }, []);

  /** Быстро гасит все звучащие сейчас голоса (при частых тапах). */
  const silenceVoices = useCallback(() => {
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
      param.linearRampToValueAtTime(0, now + 0.12);
      source.stop(now + 0.15);
    });
  }, []);

  const startVoice = useCallback(
    (ctx: AudioContext, buffer: AudioBuffer, options: VoiceOptions) => {
      const now = ctx.currentTime;
      const startAt = Math.max(now, options.at ?? now);
      const duration = Math.max(0.05, options.duration);
      const endAt = startAt + duration;
      const volume = options.volume ?? 1;
      const attack = Math.min(options.fadeIn ?? 0.01, duration * 0.5);
      const release = Math.min(options.fadeOut ?? 0.2, duration * 0.5);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      if (options.rate && options.rate !== 1) source.playbackRate.value = options.rate;

      const gain = ctx.createGain();
      source.connect(gain).connect(ctx.destination);

      gain.gain.setValueAtTime(0, startAt);
      gain.gain.linearRampToValueAtTime(volume, startAt + attack);
      gain.gain.setValueAtTime(volume, Math.max(startAt + attack, endAt - release));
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
    },
    [],
  );

  const loadSwitchBuffer = useCallback(async () => {
    if (switchBufferRef.current) return switchBufferRef.current;

    const ctx = ensureContext();
    if (!ctx) return null;

    if (!switchDecodingRef.current) {
      switchDecodingRef.current = (async () => {
        try {
          let data = switchRawRef.current;
          if (!data) {
            const response = await fetch(switchSound);
            data = await response.arrayBuffer();
            switchRawRef.current = data;
          }

          // decodeAudioData «съедает» буфер, поэтому отдаём копию
          switchBufferRef.current = await ctx.decodeAudioData(data.slice(0));
        } catch {
          switchBufferRef.current = null;
        }

        return switchBufferRef.current;
      })();
    }

    return switchDecodingRef.current;
  }, [ensureContext]);

  const loadSongBuffer = useCallback(
    async (url: string) => {
      if (songBufferRef.current?.url === url) return songBufferRef.current.buffer;

      const ctx = ensureContext();
      if (!ctx) return null;

      try {
        const response = await fetch(url);
        const data = await response.arrayBuffer();
        const buffer = await ctx.decodeAudioData(data);

        // В памяти держим только одну песню: записи могут быть длинными
        songBufferRef.current = { url, buffer };
        return buffer;
      } catch {
        return null;
      }
    },
    [ensureContext],
  );

  const pickSong = useCallback(() => {
    let url = RADIO_MEDIA[Math.floor(Math.random() * RADIO_MEDIA.length)];

    if (RADIO_MEDIA.length > 1 && url === lastSongRef.current) {
      const others = RADIO_MEDIA.filter((item) => item !== url);
      url = others[Math.floor(Math.random() * others.length)];
    }

    lastSongRef.current = url;
    return url;
  }, []);

  /**
   * Переключение станции: шум настройки длится ровно столько, сколько едет стрелка,
   * а с её остановкой включается случайная песня из медиатеки (если она не пуста).
   */
  const playSwitch = useCallback(
    (travelMs: number, visibleMs: number) => {
      void (async () => {
        const ctx = ensureContext();
        if (!ctx) return;
        if (ctx.state === "suspended") void ctx.resume();

        silenceVoices();
        const startedAt = ctx.currentTime;
        const travel = Math.max(0.3, travelMs / 1000);

        // 1. Шум настройки — отдельный файл переключения, со случайного места
        const switchBuffer = await loadSwitchBuffer();
        if (switchBuffer) {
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
          });
        }

        // 2. Медиатека песен: случайный файл и случайное место начала
        if (RADIO_MEDIA.length === 0) return;

        const url = pickSong();
        const songBuffer = await loadSongBuffer(url);
        if (!songBuffer) return;

        const songStart = Math.max(ctx.currentTime, startedAt + travel);
        const wanted = Math.max(0.6, visibleMs / 1000 - travel);
        const duration = Math.min(wanted, songBuffer.duration);
        const offset = Math.max(0, Math.random() * (songBuffer.duration - duration));

        startVoice(ctx, songBuffer, {
          at: songStart,
          offset,
          duration,
          fadeIn: 0.25,
          fadeOut: Math.min(0.9, duration * 0.4),
          volume: 0.9,
        });
      })();
    },
    [ensureContext, loadSongBuffer, loadSwitchBuffer, pickSong, silenceVoices, startVoice],
  );

  return { playSwitch };
};
