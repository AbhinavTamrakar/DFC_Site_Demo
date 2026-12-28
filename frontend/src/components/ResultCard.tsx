import { cn } from "@/lib/format";
import type { LeagueResult, MatchOutcome } from "@/lib/types";

const OUTCOME_STYLES: Record<MatchOutcome, string> = {
  W: "bg-yellow text-navy",
  D: "bg-royal text-white",
  L: "bg-navy text-white",
};

const OUTCOME_LABELS: Record<MatchOutcome, string> = {
  W: "Win",
  D: "Draw",
  L: "Loss",
};

interface ResultCardProps {
  result: LeagueResult;
  className?: string;
}

/** Matchday result card. Dhangadhi FC's score is always shown first. */
export function ResultCard({ result, className }: ResultCardProps) {
  return (
    <article
      data-reveal
      className={cn(
        "group relative flex h-full flex-col overflow-hidden border-2 border-navy/10 bg-white p-4 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-navy hover:shadow-[7px_7px_0_0_#FED406] sm:p-5",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-royal transition-transform duration-500 ease-out group-hover:scale-x-100"
      />
      <div className="flex items-center justify-between gap-3">
        <p className="label text-[0.66rem] text-navy/50">
          {result.competition} · {result.season}
        </p>
        <span
          className={cn(
            "inline-flex h-7 items-center justify-center px-2.5 font-condensed text-[0.72rem] font-extrabold uppercase tracking-[0.12em]",
            OUTCOME_STYLES[result.outcome],
          )}
        >
          {OUTCOME_LABELS[result.outcome]}
        </span>
      </div>

      <div className="mt-5 flex flex-1 items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="font-condensed text-[0.68rem] font-bold uppercase tracking-[0.16em] text-royal">
            Dhangadhi FC
          </p>
          <h3 className="display mt-1 break-words text-[1.5rem] leading-[0.95] text-navy sm:text-[1.72rem]">
            {result.opponent}
          </h3>
        </div>
        <p
          className="display shrink-0 text-[2.7rem] leading-none text-navy sm:text-[3rem]"
          aria-label={`Dhangadhi FC ${result.dhangadhiScore}, ${result.opponent} ${result.opponentScore}`}
        >
          {result.dhangadhiScore}
          <span aria-hidden="true" className="mx-1 text-royal/45">
            –
          </span>
          {result.opponentScore}
        </p>
      </div>

      <p className="mt-4 border-t border-navy/10 pt-3 font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.13em] text-navy/45">
        Dhangadhi score first
      </p>
    </article>
  );
}
