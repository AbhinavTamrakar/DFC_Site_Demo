import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/format";

interface WordmarkProps {
  className?: string;
  /** Use the shorter label on very narrow screens. */
  compact?: boolean;
}

export function Wordmark({ className, compact = false }: WordmarkProps) {
  return (
    <Link
      href="/"
      aria-label="Dhangadhi FC — home"
      className={cn("group inline-flex shrink-0 items-center gap-2.5 sm:gap-3", className)}
    >
      <span className="relative block h-11 w-11 shrink-0 overflow-hidden rounded-[3px] bg-yellow transition-transform duration-500 ease-out group-hover:-rotate-6 group-hover:scale-105 sm:h-12 sm:w-12">
        <Image
          src="/images/crest.png"
          alt=""
          fill
          sizes="48px"
          className="object-cover"
          priority
        />
      </span>
      <span className="flex min-w-0 flex-col leading-none">
        <span className="font-display text-[1.3rem] uppercase tracking-[0.02em] text-white sm:text-[1.45rem]">
          Dhangadhi <span className="text-yellow">FC</span>
        </span>
        <span
          className={cn(
            "mt-1 font-condensed text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-white/60 sm:text-[0.68rem]",
            compact && "hidden xs:block",
          )}
        >
          Far-West · Est. 2021
        </span>
      </span>
    </Link>
  );
}
