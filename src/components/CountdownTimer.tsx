import { Snowflake } from "@/components/Snowflake";
import { useCountdown } from "@/hooks/use-countdown";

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
        <span key={i} className="inline-flex min-w-[0.6em] justify-center">
          {digit}
        </span>
      ))}
  </span>
);

export const CountdownTimer = () => {
  const countdown = useCountdown();

  return (
    <section className="flex w-full max-w-xl flex-col items-center text-center lg:items-start lg:text-left">
      <p
        className="rise font-label text-[0.62rem] uppercase tracking-[0.42em] text-ink/55 sm:text-[0.72rem]"
        style={{ animationDelay: "80ms" }}
      >
        Новый год · {countdown.targetYear}
      </p>

      <h1
        className="rise mt-4 text-balance font-display text-[clamp(1.7rem,6.4vw,3.15rem)] leading-[1.14] text-crimson sm:mt-5"
        style={{ animationDelay: "160ms" }}
      >
        До Нового года осталось
      </h1>

      <div
        className="rise mt-6 flex w-full items-center gap-4 sm:mt-8"
        style={{ animationDelay: "240ms" }}
      >
        <span className="h-px flex-1 bg-crimson/25" />
        <Snowflake spin={false} className="h-5 w-5 shrink-0 text-gold" />
        <span className="h-px flex-1 bg-crimson/25" />
      </div>

      <div className="mt-6 w-full border-y border-crimson/20 py-5 sm:mt-8 sm:py-6">
        <div className="grid w-full grid-cols-4 divide-x divide-crimson/20">
          {units.map((unit, index) => {
            const value = countdown[unit.key];
            const label = plural(value, unit.forms);

            return (
              <div
                key={unit.key}
                className="rise flex flex-col items-center gap-2 px-1 sm:gap-3 sm:px-4"
                style={{ animationDelay: `${320 + index * 90}ms` }}
              >
                <span className="sr-only">
                  {value} {label}
                </span>
                <span className="font-num text-[clamp(1.9rem,8.6vw,3.9rem)] leading-none text-ink">
                  <Digits value={value} />
                </span>
                <span
                  aria-hidden="true"
                  className="font-label text-[0.56rem] uppercase tracking-[0.2em] text-crimson sm:text-[0.66rem] sm:tracking-[0.28em]"
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <p
        className="rise mt-7 font-label text-[0.68rem] uppercase tracking-[0.24em] text-ink/60 sm:mt-9 sm:text-[0.78rem]"
        style={{ animationDelay: "660ms" }}
      >
        1 января {countdown.targetYear} · 00:00 по Владивостоку
      </p>
    </section>
  );
};
