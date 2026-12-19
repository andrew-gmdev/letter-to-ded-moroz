import { CountdownTimer } from "@/components/CountdownTimer";
import { IllustrationSlideshow } from "@/components/IllustrationSlideshow";

const Index = () => {
  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-ink font-display antialiased">
      {/* Иллюстрации как обои: на весь экран, под текстом */}
      <IllustrationSlideshow className="absolute inset-0" />

      {/* Затемнение сверху и снизу, чтобы текст читался поверх рисунка */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(18,10,8,0.66)_0%,rgba(18,10,8,0.14)_26%,rgba(18,10,8,0)_46%,rgba(18,10,8,0.22)_64%,rgba(18,10,8,0.6)_84%,rgba(18,10,8,0.86)_100%)]"
      />
      <div aria-hidden="true" className="paper-grain pointer-events-none absolute inset-0 z-20" />

      <main className="relative z-10 flex h-full flex-col items-center justify-between px-6 py-10 text-center sm:px-10 sm:py-14">
        <h1
          className="rise text-balance text-[clamp(2.1rem,7.4vw,4.4rem)] leading-[1.15] text-paper [text-shadow:0_2px_24px_rgba(15,8,5,0.7)]"
          style={{ animationDelay: "60ms" }}
        >
          До Нового года осталось
        </h1>

        <CountdownTimer />
      </main>
    </div>
  );
};

export default Index;
