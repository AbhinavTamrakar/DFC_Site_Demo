import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { BrushStripes } from "@/components/BrushStripes";
import { EmptyState } from "@/components/EmptyState";
import { PageHero } from "@/components/PageHero";
import { PlayerSilhouette } from "@/components/PlayerSilhouette";
import { SquadGrid } from "@/components/SquadGrid";
import { cn } from "@/lib/format";
import { api } from "@/lib/services";
import type { Player } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Squad",
  description:
    "Meet Dhangadhi FC's 22-player 2027 squad, led by marquee player Devendra Tamang and city star Tikendra Singh Thapa.",
};

const CARD_THEMES = [
  { bg: "bg-royal", dots: "text-white/15", jersey: "yellow" as const, dark: true },
  { bg: "bg-navy", dots: "text-white/10", jersey: "yellow" as const, dark: true },
  { bg: "bg-yellow", dots: "text-navy/15", jersey: "blue" as const, dark: false },
  { bg: "bg-[#0B2E60]", dots: "text-white/12", jersey: "yellow" as const, dark: true },
];

export default async function SquadPage() {
  const squad = await api.squad.getSquad();
  const marquee = squad.find((player) => player.role === "Marquee");
  const cityStar = squad.find((player) => player.role === "City star");
  const players = squad.filter((p) => !["Coach", "Staff"].includes(p.role));
  const staff = squad.filter((p) => ["Coach", "Staff"].includes(p.role));

  return (
    <>
      <PageHero
        eyebrow="2027 squad"
        crumbs={[{ label: "Home", href: "/" }, { label: "Squad" }]}
        title={
          <>
            The 2027 <span className="block text-yellow">squad.</span>
          </>
        }
        description="Twenty-two players preparing for the Nepal Football League 2027, led by marquee player Devendra Tamang and city star Tikendra Singh Thapa."
        watermark="2027"
        aside={
          <div className="border border-white/15 bg-navy/70 p-5 backdrop-blur-sm sm:p-6">
            <p className="font-condensed text-xs font-bold uppercase tracking-[0.2em] text-yellow">
              Squad size
            </p>
            <p className="display mt-2 text-7xl leading-none text-white">
              {squad.length}
              <span className="text-yellow">.</span>
            </p>
            <p className="mt-2 font-condensed text-sm font-semibold uppercase tracking-[0.14em] text-white/55">
              Players for the 2027 campaign
            </p>
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
              <div>
                <dt className="font-condensed text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-white/50">
                  Marquee
                </dt>
                <dd className="mt-0.5 font-condensed text-base font-bold uppercase tracking-wide text-white">
                  Devendra Tamang
                </dd>
              </div>
              <div>
                <dt className="font-condensed text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-white/50">
                  City star
                </dt>
                <dd className="mt-0.5 font-condensed text-base font-bold uppercase tracking-wide text-white">
                  Tikendra Singh Thapa
                </dd>
              </div>
            </dl>
          </div>
        }
      />

      {squad.length === 0 ? (
        <section className="bg-white py-14 sm:py-20">
          <div className="shell">
            <EmptyState
              eyebrow="Squad"
              title="The squad list is empty"
              description="Player details will appear here as soon as the club publishes them."
              action={
                <Link href="/club" className="btn btn-navy">
                  About the club
                </Link>
              }
            />
          </div>
        </section>
      ) : (
        <>
          {/* Headline names */}
          {(marquee || cityStar) && (
            <section className="bg-white py-14 sm:py-20 lg:py-24">
              <div className="shell">
                <div data-reveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                  <div>
                    <p className="eyebrow text-royal">
                      <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                      Headline names
                    </p>
                    <h2 className="display mt-3 text-[clamp(2.3rem,5.8vw,4.4rem)] text-navy">
                      The marquee <span className="serif-accent font-normal text-royal">&amp; the city star.</span>
                    </h2>
                  </div>
                  <p className="max-w-sm text-sm leading-relaxed text-navy/60 md:text-right">
                    Two confirmed roles at the front of the 2027 squad.
                  </p>
                </div>

                <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:gap-7">
                  {marquee ? (
                    <div data-reveal className="lg:col-span-7">
                      <MarqueeFeature player={marquee} />
                    </div>
                  ) : null}
                  {cityStar ? (
                    <div data-reveal data-reveal-delay="1" className="lg:col-span-5">
                      <CityStarFeature player={cityStar} />
                    </div>
                  ) : null}
                </div>
              </div>
            </section>
          )}

          {/* Full roster */}
          <section className="border-t-2 border-navy/10 bg-white pb-14 pt-12 sm:pb-20 sm:pt-16 lg:pb-24 lg:pt-20">
            <div className="shell">
              <div data-reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="eyebrow text-royal">
                    <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                    The full squad
                  </p>
                  <h2 className="display mt-3 text-[clamp(2.3rem,5.8vw,4.4rem)] text-navy">
                    Twenty-two <span className="serif-accent font-normal text-royal">names.</span>
                  </h2>
                </div>
                <span className="inline-flex w-fit items-center gap-2 border-2 border-navy bg-yellow px-3.5 py-2 font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-navy">
                  {squad.length} players · 2027
                </span>
              </div>

              <SquadGrid players={players} />

              {staff.length > 0 && (
                <div className="mt-16 border-t-2 border-navy/10 pt-12">
                  <p className="eyebrow text-royal">
                    <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                    Backroom
                  </p>
                  <h2 className="display mt-3 text-[clamp(2rem,4.5vw,3.2rem)] text-navy">
                    Coaching <span className="serif-accent font-normal text-royal">staff</span>
                  </h2>
                  <SquadGrid players={staff} variant="staff" />
                </div>
              )}

              <div data-reveal className="mt-8 flex items-start gap-3 border-2 border-navy/10 bg-white p-4 sm:p-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                  <Info className="h-4 w-4" />
                </span>
                <p className="text-sm leading-relaxed text-navy/65">
                  Portraits are shown as silhouettes where official photos are not available.
                  Only confirmed roles and positions are listed. The club has not published shirt
                  numbers for this squad, so none are shown.
                </p>
              </div>
            </div>
          </section>

          {/* CTA */}
          <section className="bg-royal text-white">
            <div data-reveal className="shell flex flex-col gap-6 py-10 sm:py-12 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="eyebrow text-yellow">Back the badge</p>
                <h2 className="display mt-2 text-[clamp(2rem,5vw,3.4rem)] text-white">
                  Wear the same yellow <span className="serif-accent font-normal text-yellow">&amp; blue.</span>
                </h2>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/shop" className="btn btn-yellow">
                  Shop the collection
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/fixtures" className="btn btn-outline-light">
                  Fixtures &amp; results
                </Link>
              </div>
            </div>
          </section>
        </>
      )}
    </>
  );
}

function MarqueeFeature({ player }: { player: Player }) {
  const surname = player.name.split(" ").slice(1).join(" ");
  const firstName = player.name.split(" ")[0];
  const initials = player.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <article className="relative h-full overflow-hidden border-2 border-navy bg-navy text-white">
      <div className="grid h-full sm:grid-cols-[1.08fr_0.92fr]">
        <div className="relative z-10 flex flex-col justify-between p-5 sm:p-6 lg:p-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-yellow px-3 py-1.5 font-condensed text-[0.7rem] font-extrabold uppercase tracking-[0.16em] text-navy">
                Marquee player
              </span>
              {player.position ? (
                <span className="border border-white/25 px-3 py-1.5 font-condensed text-[0.7rem] font-bold uppercase tracking-[0.16em] text-white/80">
                  {player.position}
                </span>
              ) : null}
            </div>

            <h3 className="display mt-6 text-[clamp(2.7rem,5.6vw,4.6rem)] leading-[0.86] text-white">
              {firstName} <span className="block text-yellow">{surname}</span>
            </h3>
            <p className="serif-accent mt-4 text-2xl text-white/80 sm:text-[1.8rem]">
              a defender from Jhapa.
            </p>
            <p className="mt-4 max-w-md text-[0.98rem] leading-relaxed text-white/65">
              The marquee name in Dhangadhi FC&apos;s 22-player squad for the 2027 campaign.
            </p>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-white/15 pt-5 sm:max-w-sm">
            <div>
              <dt className="font-condensed text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-white/45">
                Position
              </dt>
              <dd className="display mt-1 text-xl leading-none text-white">{player.position ?? "—"}</dd>
            </div>
            <div>
              <dt className="font-condensed text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-white/45">
                Born
              </dt>
              <dd className="display mt-1 text-xl leading-none text-white">{player.birthYear ?? "—"}</dd>
            </div>
            <div className="col-span-2">
              <dt className="font-condensed text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-white/45">
                Birthplace
              </dt>
              <dd className="display mt-1 text-xl leading-none text-white">{player.birthplace ?? "—"}</dd>
            </div>
          </dl>
        </div>

        <div className="relative min-h-[300px] overflow-hidden bg-gradient-to-b from-royal via-royal to-[#0B2C5A] sm:min-h-full">
          <div aria-hidden="true" className="dot-grid absolute inset-0 text-white/15" />
          <div aria-hidden="true" className="absolute -bottom-16 -right-10 h-[62%] w-[70%] rotate-[20deg] bg-yellow" />
          <BrushStripes className="absolute right-6 top-7 h-36 w-24 rotate-[10deg] text-yellow/85" />
          <span
            aria-hidden="true"
            className="display absolute left-5 top-3 text-[6rem] leading-none text-white/10 lg:text-[7.5rem]"
          >
            {initials}
          </span>
          <div className="absolute inset-x-0 bottom-0 top-7 mx-auto w-[90%]">
            <PlayerSilhouette jersey="yellow" imageUrl={(player as { image_url?: string | null }).image_url} alt={player.name} />
          </div>
          <span className="absolute bottom-4 left-5 border border-white/25 bg-navy/70 px-2.5 py-1 font-condensed text-[0.66rem] font-bold uppercase tracking-[0.16em] text-yellow backdrop-blur-sm">
            Our marquee
          </span>
        </div>
      </div>
    </article>
  );
}

function CityStarFeature({ player }: { player: Player }) {
  return (
    <article className="relative flex h-full flex-col overflow-hidden border-2 border-navy bg-yellow text-navy shadow-[8px_8px_0_0_#07112B]">
      <div className="flex items-center justify-between px-5 py-4">
        <span className="bg-navy px-3 py-1.5 font-condensed text-[0.7rem] font-extrabold uppercase tracking-[0.16em] text-yellow">
          City star
        </span>
        <span className="font-condensed text-[0.7rem] font-bold uppercase tracking-[0.16em] text-navy/60">
          2027 squad
        </span>
      </div>

      <div className="relative mx-4 min-h-[280px] flex-1 overflow-hidden bg-royal sm:min-h-[320px]">
        <div aria-hidden="true" className="dot-grid absolute inset-0 text-white/15" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-royal to-[#0B2A57]" />
        <BrushStripes className="absolute right-5 top-5 h-32 w-20 rotate-[8deg] text-yellow/85" />
        <div className="absolute inset-x-0 bottom-0 top-4 mx-auto w-[86%]">
          <PlayerSilhouette jersey="yellow" imageUrl={(player as { image_url?: string | null }).image_url} alt={player.name} />
        </div>
      </div>

      <div className="px-5 pb-5 pt-5 sm:px-6 sm:pb-6">
        <h3 className="display text-[clamp(2.1rem,4vw,2.8rem)] leading-[0.9] text-navy">
          {player.name}
        </h3>
        <p className="mt-2 font-condensed text-sm font-bold uppercase tracking-[0.15em] text-navy/70">
          {player.position ?? "Goalkeeper"} · City star
        </p>
      </div>
    </article>
  );
}

function SquadCard({ player, index }: { player: Player; index: number }) {
  const theme = CARD_THEMES[index % CARD_THEMES.length];
  const isHeadline = player.role !== "Squad";
  const roleLabel = isHeadline ? player.role : "2027 squad";
  const meta = [player.position, player.birthYear ? `Born ${player.birthYear}` : null, player.birthplace]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="group flex h-full flex-col border-2 border-navy/10 bg-white transition-all duration-300 ease-out hover:-translate-y-1 hover:border-navy hover:shadow-[7px_7px_0_0_#FED406]">
      <div className={cn("sheen relative aspect-[4/5] overflow-hidden", theme.bg)}>
        <div aria-hidden="true" className={cn("dot-grid absolute inset-0", theme.dots)} />
        {isHeadline ? (
          <BrushStripes
            className={cn(
              "absolute right-4 top-4 h-24 w-14 rotate-[8deg]",
              theme.dark ? "text-yellow/85" : "text-royal/70",
            )}
          />
        ) : null}
        <div className="absolute inset-x-0 bottom-0 top-4 mx-auto w-[88%] transition-transform duration-700 ease-out group-hover:scale-[1.06]">
          <PlayerSilhouette jersey={theme.jersey} imageUrl={(player as { image_url?: string | null }).image_url} alt={player.name} />
        </div>
        {isHeadline ? (
          <span
            className={cn(
              "absolute left-2.5 top-2.5 px-2 py-1 font-condensed text-[0.64rem] font-extrabold uppercase tracking-[0.14em] sm:left-3 sm:top-3",
              theme.dark ? "bg-yellow text-navy" : "bg-navy text-yellow",
            )}
          >
            {player.role}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="font-condensed text-[0.62rem] font-bold uppercase tracking-[0.16em] text-royal sm:text-[0.68rem]">
          {roleLabel}
        </p>
        <h3 className="display mt-1.5 break-words text-[1.05rem] leading-[1.02] text-navy transition-colors group-hover:text-royal sm:text-[1.3rem]">
          {player.name}
        </h3>
        {meta ? (
          <p className="mt-2 font-condensed text-[0.7rem] font-semibold uppercase leading-snug tracking-[0.1em] text-navy/55 sm:text-[0.76rem]">
            {meta}
          </p>
        ) : null}
      </div>
    </article>
  );
}
