import { CountdownTimer } from "@/components/CountdownTimer";
import { Snowflake } from "@/components/Snowflake";
import { StarField } from "@/components/StarField";

const Index = () => {
  return (
    <div className="relative min-h-screen overflow-hidden bg-night font-sans text-ink antialiased">
      <StarField />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ice/10 blur-[130px]"
      />

      <main className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6 py-16 text-center">
        <Snowflake className="rise h-14 w-14 text-gold drop-shadow-[0_0_18px_rgba(232,176,75,0.32)] sm:h-16 sm:w-16" />

        <div className="mt-8 sm:mt-10">
          <CountdownTimer />
        </div>
      </main>
    </div>
  );
};

export default Index;
