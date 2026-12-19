import { useCallback, useEffect, useRef } from "react";
import radioSwitchSound from "@/assets/radio-switch.aac";

/**
 * Звук переключения станции. Длительность файла подгоняется под время хода стрелки:
 * если файл длиннее — берём его хвост (щелчок попадает в остановку стрелки),
 * если короче — слегка замедляем, чтобы он ровно заполнил ход.
 */
export const useRadioSound = () => {
  const ctxRef = useRef<AudioContext | null>(null);
  const bufferRef = useRef<AudioBuffer | null>(null);
  const rawRef = useRef<ArrayBuffer | null>(null);
  const loadingRef = useRef<Promise<void> | null>(null);
  const lastOffsetRef = useRef(0);

  // Файл локальный, но подгружаем заранее, чтобы первый тап не ждал загрузки
  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const response = await fetch(radioSwitchSound);
        const data = await response.arrayBuffer();
        if (!cancelled) rawRef.current = data;
      } catch {
        // без звука всё остальное продолжает работать
      }
    })();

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

  const ensureBuffer = useCallback(async () => {
    if (bufferRef.current) return bufferRef.current;

    if (!ctxRef.current) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ctxRef.current = new Ctor();
    }
    const ctx = ctxRef.current;

    if (!loadingRef.current) {
      loadingRef.current = (async () => {
        try {
          let data = rawRef.current;
          if (!data) {
            const response = await fetch(radioSwitchSound);
            data = await response.arrayBuffer();
            rawRef.current = data;
          }
          // decodeAudioData «съедает» буфер, поэтому отдаём копию
          bufferRef.current = await ctx.decodeAudioData(data.slice(0));
        } catch {
          bufferRef.current = null;
        }
      })();
    }

    await loadingRef.current;
    return bufferRef.current;
  }, []);

  const playSwitch = useCallback(
    (travelMs: number) => {
      void (async () => {
        const buffer = await ensureBuffer();
        const ctx = ctxRef.current;
        if (!buffer || !ctx) return;

        if (ctx.state === "suspended") void ctx.resume();

        const travel = Math.max(0.3, travelMs / 1000);
        const clip = buffer.duration;

        const source = ctx.createBufferSource();
        source.buffer = buffer;

        const gain = ctx.createGain();
        source.connect(gain).connect(ctx.destination);

        const now = ctx.currentTime;
        let offset = 0;

        if (clip > travel + 0.05) {
          // Длинный файл: каждый раз берём новый случайный кусок,
          // чтобы переключения звучали по-разному
          const span = clip - travel;
          let next = Math.random() * span;

          // Стараемся не попасть туда же, где играли в прошлый раз
          if (span > 1 && Math.abs(next - lastOffsetRef.current) < span * 0.15) {
            next = Math.random() * span;
          }

          lastOffsetRef.current = next;
          offset = next;
        } else if (clip < travel - 0.05) {
          // Звук короче — слегка замедляем, чтобы он заполнил весь ход
          source.playbackRate.value = Math.max(0.5, clip / travel);
        }

        // Мягкие края, чтобы подрезанный звук не щёлкал
        const attack = offset > 0 ? 0.05 : 0.004;
        const release = Math.min(0.25, travel * 0.35);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(1, now + attack);
        gain.gain.setValueAtTime(1, now + Math.max(attack, travel - release));
        gain.gain.linearRampToValueAtTime(0, now + travel);

        source.start(now, offset);
        source.stop(now + travel);
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
        };
      })();
    },
    [ensureBuffer],
  );

  return { playSwitch };
};
