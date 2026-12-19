import { CountdownTimer } from "@/components/CountdownTimer";
import { IllustrationSlideshow } from "@/components/IllustrationSlideshow";

const Index = () => {
  return (
    <div className="postcard-bg relative min-h-screen overflow-hidden font-label text-ink antialiased">
      {/* Фактура бумаги поверх всей страницы */}
      <div aria-hidden="true" className="paper-grain pointer-events-none fixed inset-0 z-30" />

      {/* Двойная рамка открытки */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-2.5 z-20 rounded-[1.75rem] border border-crimson/25 sm:inset-4"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-[0.85rem] z-20 rounded-[1.4rem] border border-gold/45 sm:inset-[1.45rem]"
      />

      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col items-center justify-center gap-8 px-7 py-10 sm:gap-11 sm:px-12 sm:py-14 lg:flex-row lg:items-center lg:gap-14 lg:px-16">
        <div
          className="rise w-full max-w-[11rem] shrink-0 sm:max-w-[14.5rem] lg:w-auto lg:max-w-none"
          style={{ animationDelay: "60ms" }}
        >
          <figure className="rounded-[1.6rem] border border-crimson/20 bg-paper-deep/60 p-2 shadow-[0_22px_48px_-26px_rgba(74,28,18,0.65)] sm:p-2.5">
            <IllustrationSlideshow className="rounded-[1.15rem] lg:h-[min(66vh,560px)] lg:w-[calc(min(66vh,560px)*768/1376)]" />
          </figure>
        </div>

        <CountdownTimer />
      </main>
    </div>
  );
};

export default Index;
