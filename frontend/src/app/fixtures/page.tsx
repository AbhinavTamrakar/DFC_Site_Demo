import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarClock, Clock, MapPin, Trophy } from "lucide-react";
import { BrushStripes } from "@/components/BrushStripes";
import { EmptyState } from "@/components/EmptyState";
import { PageHero } from "@/components/PageHero";
import { cn, formatDateTime } from "@/lib/format";
import { api } from "@/lib/services";
import type { LeagueResult, MatchOutcome } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Fixtures & Results",
  description:
    "Dhangadhi FC's NFL 2027 fixture information (to be announced) and the full 2025 Nepal Super League stage results, with Dhangadhi's score always listed first.",
};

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

export default async function FixturesPage() {
  const [schedule, results] = await Promise.all([
    api.matches.getUpcomingSchedule(),
    api.matches.getResults(),
  ]);

  const wins = results.filter((result) => result.outcome === "W").length;
  const draws = results.filter((result) => result.outcome === "D").length;
  const losses = results.filter((result) => result.outcome === "L").length;
  const goalsFor = results.reduce((sum, result) => sum + result.dhangadhiScore, 0);
  const goalsAgainst = results.reduce((sum, result) => sum + result.opponentScore, 0);
  const season = results[0]?.season ?? 2025;
  const fixtures = schedule.fixtures;
  const fixturesTba = schedule.status === "to_be_announced" || fixtures.length === 0;

  return (
    <>
      <PageHero
        eyebrow="Fixtures & results"
        crumbs={[{ label: "Home", href: "/" }, { label: "Fixtures & Results" }]}
        title={
          <>
            Next up:{" "}
            <span className="block text-yellow">
              NFL {schedule.season}.
            </span>
          </>
        }
        description="Preparing for the Nepal Football League, with the fixture list still to be announced. Behind us: a 2025 league stage of three wins, two draws and one defeat."
        watermark="FIXTURES"
        aside={
          <div className="border border-white/15 bg-navy/70 p-5 backdrop-blur-sm sm:p-6">
            <p className="font-condensed text-xs font-bold uppercase tracking-[0.2em] text-yellow">
              {schedule.competition}
            </p>
            <div className="mt-3 flex items-end justify-between gap-3">
              <p className="display text-6xl leading-none text-white sm:text-7xl">
                {schedule.season}
              </p>
              <span className="mb-1 bg-yellow px-2.5 py-1 font-condensed text-[0.7rem] font-extrabold uppercase tracking-[0.14em] text-navy">
                {fixturesTba ? "Fixtures TBA" : `${fixtures.length} fixtures`}
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-white/65">
              {schedule.message}
            </p>
          </div>
        }
      />

      {/* NFL 2027 */}
      <section className="relative isolate overflow-hidden bg-white py-14 sm:py-20 lg:py-24">
        <div className="shell">
          <div data-reveal className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                Upcoming · {schedule.competition}
              </p>
              <h2 className="display mt-3 text-[clamp(2.3rem,6vw,4.6rem)] text-navy">
                NFL {schedule.season}{" "}
                <span className="serif-accent font-normal text-royal">fixtures.</span>
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-navy/60 md:text-right">
              Fixtures, kick-off times and the home ground will be published here as soon as the
              league announces them.
            </p>
          </div>

          {fixturesTba ? (
            <div data-reveal className="relative mt-8 overflow-hidden border-2 border-navy bg-navy text-white">
              <div
                aria-hidden="true"
                className="dot-grid pointer-events-none absolute inset-0 text-white/10"
              />
              <BrushStripes className="pointer-events-none absolute -bottom-8 -right-2 h-56 w-32 rotate-[10deg] text-royal/80 sm:right-10 lg:h-72 lg:w-44" />
              <div className="relative grid gap-10 p-5 sm:p-8 lg:grid-cols-12 lg:items-center lg:gap-8 lg:p-10">
                <div className="lg:col-span-7">
                  <span className="inline-flex items-center gap-2 border border-yellow/50 px-3 py-1.5 font-condensed text-[0.72rem] font-bold uppercase tracking-[0.16em] text-yellow">
                    <CalendarClock className="h-4 w-4" aria-hidden="true" />
                    To be announced
                  </span>
                  <p className="display mt-6 text-[clamp(3.2rem,10vw,7rem)] leading-[0.84] text-white">
                    Fixtures{" "}
                    <span className="serif-accent block font-normal text-yellow">
                      coming soon.
                    </span>
                  </p>
                  <p className="mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
                    {schedule.message}
                  </p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <Link href="/squad" className="btn btn-yellow">
                      Meet the 2027 squad
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <Link href="/news" className="btn btn-outline-light">
                      Read the sample news
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <dl className="divide-y divide-white/12 border-y border-white/15">
                    <div className="flex items-start justify-between gap-4 py-4">
                      <dt className="flex items-center gap-2.5 font-condensed text-xs font-bold uppercase tracking-[0.16em] text-white/50">
                        <Trophy className="h-4 w-4 text-yellow" aria-hidden="true" />
                        Competition
                      </dt>
                      <dd className="text-right font-condensed text-base font-bold uppercase tracking-wide text-white sm:text-lg">
                        {schedule.competition}
                        <span className="block text-yellow">{schedule.season}</span>
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-4 py-4">
                      <dt className="flex items-center gap-2.5 font-condensed text-xs font-bold uppercase tracking-[0.16em] text-white/50">
                        <Clock className="h-4 w-4 text-yellow" aria-hidden="true" />
                        Fixture list
                      </dt>
                      <dd className="text-right font-condensed text-base font-bold uppercase tracking-wide text-white sm:text-lg">
                        To be announced
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-4 py-4">
                      <dt className="flex items-center gap-2.5 font-condensed text-xs font-bold uppercase tracking-[0.16em] text-white/50">
                        <MapPin className="h-4 w-4 text-yellow" aria-hidden="true" />
                        Home ground
                      </dt>
                      <dd className="text-right font-condensed text-base font-bold uppercase tracking-wide text-white sm:text-lg">
                        To be announced
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          ) : (
            <ul className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {fixtures.map((fixture, index) => (
                <li
                  key={fixture.id}
                  data-reveal
                  data-reveal-delay={String(index % 3)}
                  className="flex flex-col border-2 border-navy bg-white p-5 shadow-[6px_6px_0_0_#FED406] sm:p-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="label text-[0.68rem] text-royal">
                      {fixture.competition} · {fixture.season}
                    </span>
                    <span className="bg-yellow px-2.5 py-1 font-condensed text-[0.68rem] font-extrabold uppercase tracking-[0.14em] text-navy">
                      Scheduled
                    </span>
                  </div>
                  <h3 className="display mt-5 text-[1.9rem] leading-none text-navy">
                    {fixture.opponent}
                  </h3>
                  <dl className="mt-5 space-y-2 border-t border-navy/10 pt-4 text-sm text-navy/70">
                    <div className="flex items-center gap-2">
                      <CalendarClock className="h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
                      <dt className="sr-only">Kick-off</dt>
                      <dd>{formatDateTime(fixture.kickoff)}</dd>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
                      <dt className="sr-only">Venue</dt>
                      <dd>{fixture.venue}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* 2025 results */}
      <section className="relative isolate overflow-hidden bg-yellow py-14 text-navy sm:py-20 lg:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
        >
          <div className="ambient-drift absolute -right-24 top-0 h-full w-1/3 rotate-12 bg-white/25" />
          <div className="dot-grid ambient-drift-reverse absolute bottom-6 left-[4%] h-32 w-44 text-navy/20" />
        </div>

        <div className="shell relative">
          <div data-reveal className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                Results · {season} Nepal Super League
              </p>
              <h2 className="display mt-3 text-[clamp(2.3rem,6vw,4.6rem)] text-navy">
                {season} league stage.{" "}
                <span className="serif-accent font-normal text-royal">
                  Match by match.
                </span>
              </h2>
            </div>
            <div className="grid w-full max-w-md grid-cols-4 border-2 border-navy bg-white shadow-[6px_6px_0_0_#07112B]">
              {[
                { label: "Played", value: results.length },
                { label: "Won", value: wins },
                { label: "Drawn", value: draws },
                { label: "Lost", value: losses },
              ].map((stat, index) => (
                <div
                  key={stat.label}
                  className={cn(
                    "px-2 py-3.5 text-center sm:px-3 sm:py-4",
                    index > 0 && "border-l-2 border-navy/10",
                  )}
                >
                  <p className="display text-3xl leading-none text-navy sm:text-4xl">
                    {stat.value}
                  </p>
                  <p className="mt-1.5 font-condensed text-[0.64rem] font-bold uppercase tracking-[0.14em] text-navy/55 sm:text-[0.7rem]">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <p data-reveal className="mt-5 max-w-3xl text-sm leading-relaxed text-navy/70 sm:text-base">
            Dhangadhi FC finished third in {season}. Six league-stage matches produced {wins} wins,{" "}
            {draws} draws and {losses} defeat
            {losses === 1 ? "" : "s"}, with {goalsFor} scored and {goalsAgainst} conceded.
          </p>

          {results.length > 0 ? (
            <>
              {/* Desktop table-like list */}
              <div data-reveal className="mt-8 hidden overflow-hidden border-2 border-navy bg-white md:block">
                <div className="grid grid-cols-12 items-center gap-4 border-b-2 border-navy bg-navy px-6 py-3 font-condensed text-[0.7rem] font-bold uppercase tracking-[0.18em] text-yellow">
                  <span className="col-span-1">#</span>
                  <span className="col-span-5">Opponent</span>
                  <span className="col-span-2 text-center">Score (DFC first)</span>
                  <span className="col-span-2">Result</span>
                  <span className="col-span-2 text-right">Stage</span>
                </div>
                <ol className="divide-y-2 divide-navy/10">
                  {results.map((result, index) => (
                    <li
                      key={result.id}
                      className="grid grid-cols-12 items-center gap-4 px-6 py-4 transition-colors hover:bg-yellow/20"
                    >
                      <span className="col-span-1 font-condensed text-sm font-bold tracking-[0.12em] text-navy/45">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="col-span-5">
                        <p className="display text-[1.55rem] leading-none text-navy">
                          {result.opponent}
                        </p>
                        <p className="mt-1.5 font-condensed text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-navy/50">
                          {result.competition} · {result.season}
                        </p>
                      </div>
                      <p
                        className="col-span-2 text-center font-display text-[2rem] leading-none text-navy"
                        aria-label={`Dhangadhi FC ${result.dhangadhiScore}, ${result.opponent} ${result.opponentScore}`}
                      >
                        {result.dhangadhiScore}
                        <span aria-hidden="true" className="mx-1.5 text-royal/45">
                          –
                        </span>
                        {result.opponentScore}
                      </p>
                      <div className="col-span-2">
                        <span
                          className={cn(
                            "inline-flex h-8 min-w-16 items-center justify-center px-3 font-condensed text-xs font-extrabold uppercase tracking-[0.14em]",
                            OUTCOME_STYLES[result.outcome],
                          )}
                        >
                          {OUTCOME_LABELS[result.outcome]}
                        </span>
                      </div>
                      <span className="col-span-2 text-right font-condensed text-sm font-semibold uppercase tracking-[0.1em] text-navy/60">
                        {result.stage}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Mobile / tablet cards */}
              <ul className="mt-8 grid gap-3 md:hidden">
                {results.map((result, index) => (
                  <ResultRow key={result.id} result={result} index={index} />
                ))}
              </ul>
            </>
          ) : (
            <EmptyState
              className="mt-8"
              eyebrow="Results"
              title="No results to show"
              description="League results will appear here once they are available from the club."
            />
          )}

          <div data-reveal className="mt-7 flex flex-col gap-4 border-t-2 border-navy/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-2xl text-sm leading-relaxed text-navy/65">
              Dhangadhi FC finished as Nepal Super League runners-up in 2021 and 2023 and third in
              2025. A first league title is still to come. Every score lists Dhangadhi first.
            </p>
            <Link
              href="/news/2025-league-stage-review"
              className="group inline-flex shrink-0 items-center gap-1.5 font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-royal transition-colors hover:text-navy"
            >
              Read the sample review
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-navy text-white">
        <div data-reveal className="shell flex flex-col gap-6 py-10 sm:py-12 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="eyebrow text-yellow">Follow the club</p>
            <h2 className="display mt-2 text-[clamp(2rem,5vw,3.4rem)] text-white">
              Fixture news, first.
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/news" className="btn btn-yellow">
              Visit the newsroom
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/club" className="btn btn-outline-light">
              About the club
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function ResultRow({ result, index }: { result: LeagueResult; index: number }) {
  return (
    <li
      data-reveal
      data-reveal-delay={String(index % 3)}
      className="border-2 border-navy bg-white p-4 shadow-[4px_4px_0_0_#07112B]"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="label text-[0.66rem] text-navy/50">
          Match {String(index + 1).padStart(2, "0")} · {result.stage}
        </p>
        <span
          className={cn(
            "inline-flex h-7 items-center justify-center px-2.5 font-condensed text-[0.7rem] font-extrabold uppercase tracking-[0.12em]",
            OUTCOME_STYLES[result.outcome],
          )}
        >
          {OUTCOME_LABELS[result.outcome]}
        </span>
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="font-condensed text-[0.66rem] font-bold uppercase tracking-[0.16em] text-royal">
            Dhangadhi FC
          </p>
          <h3 className="display mt-1 break-words text-[1.45rem] leading-[0.95] text-navy">
            {result.opponent}
          </h3>
        </div>
        <p
          className="display shrink-0 text-[2.6rem] leading-none text-navy"
          aria-label={`Dhangadhi FC ${result.dhangadhiScore}, ${result.opponent} ${result.opponentScore}`}
        >
          {result.dhangadhiScore}
          <span aria-hidden="true" className="mx-1 text-royal/45">
            –
          </span>
          {result.opponentScore}
        </p>
      </div>
    </li>
  );
}
