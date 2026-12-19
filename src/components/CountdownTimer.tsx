import type { Countdown } from "@/hooks/use-countdown";

const plural = (n: number, forms: readonly [string, string, string]) => {
  const mod100 = n % 100;
  const mod10 = n % 10;
  if (mod100 > 10 && mod100 < 20) return forms[2];
  if (mod10 === 1) return forms[0];
  if (mod10 > 1 && mod10 < 5) return forms[1];
  return forms[2];
};

const units = [
  { key: "days", forms: ["день", "дня", "дней"] },
  { key: "hours", forms: ["час", "часа", "часов"] },
  { key: "minutes", forms: ["минута", "минуты", "минут"] },
  { key: "seconds", forms: ["секунда", "секунды", "секунд"] },
] as const;

/** Позиции разделителей между группами цифр (в процентах ширины строки). */
const SEPARATORS = [25, 50, 75];

const Digits = ({ value }: { value: number }) => (
  <span className="inline-flex justify-center" aria-hidden="true">
    {value
      .toString()
      .padStart(2, "0")
      .split("")
      .map((digit, i) => (
        <span key={i} className="inline-flex min-w-[0.58em] justify-center">
          {digit}
        </span>
      ))}
  </span>
);

export const CountdownTimer = ({ countdown }: { countdown: Countdown }) => {
  return (
    <section className="flex w-full max-w-2xl flex-col items-center gap-3 font-counter opacity-90 sm:gap-5">
      <div className="rise flex justify-center" style={{ animationDelay: "80ms" }}>
        <h2 className="text-glow origin-center scale-x-[0.82] text-[clamp(1.35rem,4.2vw,2.35rem)] font-normal uppercase leading-[1.15] tracking-[0.2em] text-gold-soft">
          Обратный отсчёт
        </h2>
      </div>

      <div className="w-full">
        <div className="relative grid w-full grid-cols-4">
          {units.map((unit, index) => {
            const value = countdown[unit.key];
            const label = plural(value, unit.forms);

            return (
              <div
                key={unit.key}
                className="rise flex justify-center"
                style={{ animationDelay: `${180 + index * 90}ms` }}
              >
                <span className="sr-only">
                  {value} {label}
                </span>
                <span className="text-glow block origin-center scale-x-[0.82] text-[clamp(2.5rem,10.4vw,4.9rem)] font-light leading-[1.02] tabular-nums text-paper">
                  <Digits value={value} />
                </span>
              </div>
            );
          })}

          {SEPARATORS.map((position) => (
            <span
              key={position}
              aria-hidden="true"
              className="absolute top-1/2 h-[0.5rem] w-[0.5rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-soft shadow-[0_0_10px_2px_rgba(240,214,160,0.45),0_0_26px_6px_rgba(240,214,160,0.25)] sm:h-[0.7rem] sm:w-[0.7rem]"
              style={{ left: `${position}%` }}
            />
          ))}
        </div>

        <div className="mt-2 grid w-full grid-cols-4 sm:mt-3">
          {units.map((unit, index) => (
            <div
              key={unit.key}
              className="rise flex justify-center"
              style={{ animationDelay: `${220 + index * 90}ms` }}
            >
              <span
                aria-hidden="true"
                className="text-glow block origin-center scale-x-[0.82] text-center text-[1rem] font-normal leading-none tracking-[0.12em] text-gold-soft sm:text-[1.25rem]"
              >
                {plural(countdown[unit.key], unit.forms)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
