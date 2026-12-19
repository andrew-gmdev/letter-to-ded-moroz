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
    <section className="flex w-full max-w-2xl flex-col items-center gap-3 font-counter sm:gap-5">
      <h2
        className="rise text-[clamp(1.35rem,4.2vw,2.35rem)] font-normal uppercase leading-[1.15] tracking-[0.2em] text-gold-soft [text-shadow:0_2px_14px_rgba(15,8,5,0.75)]"
        style={{ animationDelay: "80ms" }}
      >
        Обратный отсчёт
      </h2>

      <div className="grid w-full grid-cols-4 gap-x-1 sm:gap-x-4">
        {units.map((unit, index) => {
          const value = countdown[unit.key];
          const label = plural(value, unit.forms);

          return (
            <div
              key={unit.key}
              className="rise flex flex-col items-center gap-1 sm:gap-2"
              style={{ animationDelay: `${180 + index * 90}ms` }}
            >
              <span className="sr-only">
                {value} {label}
              </span>
              <span className="text-[clamp(2.5rem,10.4vw,4.9rem)] font-light leading-[1.02] tabular-nums text-paper [text-shadow:0_4px_26px_rgba(15,8,5,0.6)]">
                <Digits value={value} />
              </span>
              <span
                aria-hidden="true"
                className="text-[1rem] font-normal leading-none tracking-[0.12em] text-gold-soft [text-shadow:0_2px_12px_rgba(15,8,5,0.75)] sm:text-[1.25rem]"
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
};
