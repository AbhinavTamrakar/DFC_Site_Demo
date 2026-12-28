interface TickerBandProps {
  items: string[];
  className?: string;
  speed?: "normal" | "slow";
  reverse?: boolean;
}

/**
 * Continuous marquee band. The track contains two identical groups so the
 * -50% translation loops seamlessly. The duplicate is hidden from assistive tech.
 */
export function TickerBand({ items, className, speed = "normal", reverse = false }: TickerBandProps) {
  const group = (
    <span className="flex shrink-0 items-center">
      {items.map((item, index) => (
        <span key={`${item}-${index}`} className="flex shrink-0 items-center">
          <span className="whitespace-nowrap px-5 sm:px-7">{item}</span>
          <span aria-hidden="true" className="text-[0.7em] opacity-80">
            ✦
          </span>
        </span>
      ))}
    </span>
  );

  return (
    <div className={`ticker overflow-hidden ${className ?? ""}`}>
      <div
        className={`ticker-track ${speed === "slow" ? "ticker-track-slow" : ""} ${
          reverse ? "ticker-track-reverse" : ""
        }`}
      >
        <span className="flex shrink-0 items-center">{group}</span>
        <span className="flex shrink-0 items-center" aria-hidden="true">
          {group}
        </span>
      </div>
    </div>
  );
}
