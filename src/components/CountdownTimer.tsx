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

const Digits = ({ value, className }: { value: number; className?: string }) => (
  <span className={`inline-flex justify-center ${className ?? ""}`} aria-hidden="true">
    {value
      .toString()
      .padStart(2, "0")
      .split("")
      .map((digit, i) => (
        <span key={i} className="inline-flex min-w-[0.66em] justify-center">
          {digit}
        </span>
      ))}
  </span>
);

export const CountdownTimer = () => {
  const countdown = useCountdown();

  return (
    <section className="flex flex-col items-center">
      <h1
        className="rise font-display text-[clamp(1.3rem,5.4vw,2.4rem)] font-medium leading-[1.15] tracking-tight text-ink"
        style={{ animationDelay: "120ms" }}
      >
        До Нового года осталось
      </h1>

      <div className="mt-9 grid w-full grid-cols-2 gap-y-9 sm:mt-12 sm:grid-cols-4 sm:gap-y-0 sm:divide-x sm:divide-white/10">
        {units.map((unit, index) => {
          const value = countdown[unit.key];
          const isSeconds = unit.key === "seconds";

          return (
            <div
              key={unit.key}
              className="rise flex flex-col items-center gap-2 sm:gap-3 sm:px-6 lg:px-10"
              style={{ animationDelay: `${240 + index * 90}ms` }}
            >
              <Digits
                value={value}
                className={`font-display text-[clamp(2.6rem,13vw,4.25rem)] font-light leading-none tracking-tight sm:text-[clamp(3.25rem,7vw,6rem)] ${
                  isSeconds ? "text-ice" : "text-ink"
                }`}
              />
              <span className="text-[0.6rem] font-medium uppercase tracking-[0.3em] text-mist sm:text-[0.7rem] sm:tracking-[0.36em]">
                {plural(value, unit.forms)}
              </span>
            </div>
          );
        })}
      </div>

      <p
        className="rise mt-10 text-xs font-medium uppercase tracking-[0.28em] text-mist/80 sm:mt-14 sm:text-[0.8rem]"
        style={{ animationDelay: "620ms" }}
      >
        1 января {countdown.targetYear} · 00:00 по Владивостоку
      </p>
    </section>
  );
};
