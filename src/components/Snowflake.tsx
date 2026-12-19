type SnowflakeProps = {
  className?: string;
  spin?: boolean;
  delayMs?: number;
};

/** Тонкий геометрический орнамент-снежинка. */
export const Snowflake = ({ className, spin = true, delayMs = 0 }: SnowflakeProps) => (
  <div className={className} style={{ animationDelay: `${delayMs}ms` }} aria-hidden="true">
    <svg
      viewBox="0 0 100 100"
      fill="none"
      className={spin ? "animate-spin-slow h-full w-full" : "h-full w-full"}
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {[0, 60, 120, 180, 240, 300].map((angle) => (
        <g key={angle} transform={`rotate(${angle} 50 50)`}>
          <line x1="50" y1="50" x2="50" y2="11" />
          <path d="M50 27 L42.5 19.5 M50 27 L57.5 19.5" />
          <path d="M50 38 L44.5 32.5 M50 38 L55.5 32.5" />
        </g>
      ))}
      <circle cx="50" cy="50" r="3.2" />
    </svg>
  </div>
);
