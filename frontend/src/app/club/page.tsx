import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Flag, Handshake, Star, Trophy } from "lucide-react";
import { BrushStripes } from "@/components/BrushStripes";
import { PageHero } from "@/components/PageHero";
import { api } from "@/lib/services";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Club",
  description:
    "The story of Dhangadhi FC: founded in 2021, unveiled under Go Dreamers Pvt. Ltd., two-time Nepal Super League runners-up and preparing for NFL 2027.",
};

export default async function ClubPage() {
  const club = await api.club.getClub();

  return (
    <>
      <PageHero
        eyebrow="The club"
        crumbs={[{ label: "Home", href: "/" }, { label: "Club" }]}
        title={
          <>
            Built in the <span className="text-yellow">Far-West.</span>
          </>
        }
        description={club.summary}
        watermark="CLUB"
        aside={
          <div className="border border-white/15 bg-navy/70 p-5 backdrop-blur-sm sm:p-6">
            <p className="font-condensed text-xs font-bold uppercase tracking-[0.2em] text-yellow">
              Next campaign
            </p>
            <p className="display mt-2 text-4xl leading-none text-white sm:text-5xl">
              NFL <span className="text-yellow">{club.currentCompetition.match(/\d{4}/)?.[0] ?? "2027"}</span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-white/65">
              Preparations are underway for the Nepal Football League. Fixtures and home ground
              are to be announced.
            </p>
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4 font-condensed text-xs font-semibold uppercase tracking-[0.14em] text-white/55">
              <span>League titles</span>
              <span className="text-yellow">Still to come</span>
            </div>
          </div>
        }
      />

      {/* Quick facts */}
      <section className="border-b-2 border-navy/10 bg-white" aria-label="Club facts">
        <div data-reveal className="shell grid grid-cols-2 gap-x-5 gap-y-7 py-8 sm:py-10 lg:grid-cols-4 lg:gap-8">
          <div>
            <p className="label text-[0.68rem] text-royal">Founded</p>
            <p className="display mt-2 text-4xl leading-none text-navy sm:text-5xl">{club.foundedYear}</p>
            <p className="mt-2 text-sm text-navy/55">Dhangadhi, Nepal</p>
          </div>
          <div>
            <p className="label text-[0.68rem] text-royal">Home ground</p>
            <p className="display mt-2 text-[1.75rem] leading-[0.95] text-navy sm:text-[2rem]">
              To be announced
            </p>
            <p className="mt-2 text-sm text-navy/55">Venue to be confirmed</p>
          </div>
          <div>
            <p className="label text-[0.68rem] text-royal">Colours</p>
            <div className="mt-3 flex items-center gap-2" aria-hidden="true">
              <span className="h-7 w-7 border-2 border-navy bg-yellow" />
              <span className="h-7 w-7 border-2 border-navy bg-royal" />
              <span className="h-7 w-7 border-2 border-navy bg-navy" />
            </div>
            <p className="mt-2 font-condensed text-base font-bold uppercase tracking-[0.1em] text-navy">
              Yellow · Blue · Navy
            </p>
          </div>
          <div>
            <p className="label text-[0.68rem] text-royal">Next up</p>
            <p className="display mt-2 text-[1.75rem] leading-[0.95] text-navy sm:text-[2rem]">
              NFL 2027
            </p>
            <p className="mt-2 text-sm text-navy/55">Nepal Football League</p>
          </div>
        </div>
      </section>

      {/* Story */}
      <section className="bg-white py-14 sm:py-20 lg:py-24">
        <div className="shell grid gap-12 lg:grid-cols-12 lg:items-start lg:gap-14">
          <div data-reveal className="lg:col-span-7">
            <p className="eyebrow text-royal">
              <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
              Our story
            </p>
            <h2 className="display mt-4 text-[clamp(2.4rem,6vw,4.6rem)] text-navy">
              From {club.foundedYear}{" "}
              <span className="serif-accent font-normal text-royal">to 2027.</span>
            </h2>
            <div className="mt-7 space-y-5 text-base leading-relaxed text-navy/75 sm:text-[1.06rem]">
              {club.story.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-8 border-l-4 border-yellow bg-navy p-5 text-white sm:p-6">
              <p className="font-condensed text-xs font-bold uppercase tracking-[0.18em] text-yellow">
                The fundamentals
              </p>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/50">
                    Founder
                  </dt>
                  <dd className="mt-0.5 font-condensed text-xl font-bold uppercase tracking-wide">
                    {club.founder}
                  </dd>
                </div>
                <div>
                  <dt className="font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/50">
                    Unveiled under
                  </dt>
                  <dd className="mt-0.5 font-condensed text-xl font-bold uppercase tracking-wide">
                    {club.unveiledBy}
                  </dd>
                </div>
                <div>
                  <dt className="font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/50">
                    Home
                  </dt>
                  <dd className="mt-0.5 font-condensed text-xl font-bold uppercase tracking-wide">
                    {club.city}, {club.province}
                  </dd>
                </div>
                <div>
                  <dt className="font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/50">
                    League titles
                  </dt>
                  <dd className="mt-0.5 font-condensed text-xl font-bold uppercase tracking-wide text-yellow">
                    {club.leagueTitles} — {club.leagueTitleStatus}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div data-reveal data-reveal-delay="1" className="lg:col-span-5">
            <div className="relative mx-auto max-w-[380px] px-4 pb-8 lg:mt-6 lg:max-w-none">
              <div
                aria-hidden="true"
                className="absolute inset-x-8 bottom-10 top-5 -rotate-[3deg] border-2 border-navy bg-royal"
              />
              <div className="relative rotate-[1.5deg] bg-yellow p-5 text-navy shadow-[10px_12px_0_0_rgba(7,17,43,0.16)] sm:p-6">
                <div className="flex items-center justify-between font-condensed text-[0.68rem] font-bold uppercase tracking-[0.18em] text-navy/70">
                  <span>The crest</span>
                  <span>Since {club.foundedYear}</span>
                </div>
                <div className="relative mx-auto aspect-square w-[86%]">
                  <Image
                    src="/images/crest.png"
                    alt="Dhangadhi FC crest — yellow shield with blue DFC monogram"
                    fill
                    sizes="(min-width: 1024px) 340px, 300px"
                    className="object-contain"
                  />
                </div>
                <div className="mt-1 bg-navy px-4 py-4 text-white sm:px-5">
                  <p className="font-condensed text-[0.68rem] font-bold uppercase tracking-[0.2em] text-yellow">
                    {club.city} · {club.province}
                  </p>
                  <p className="display mt-1.5 text-2xl leading-none sm:text-[1.8rem]">
                    Dhangadhi FC
                  </p>
                </div>
                <BrushStripes className="absolute -top-4 right-5 h-20 w-12 rotate-[8deg] text-royal" />
              </div>

              <div className="relative mt-8 flex flex-wrap gap-2">
                {club.colours.map((colour) => (
                  <span
                    key={colour}
                    className="border border-navy/20 bg-white px-3 py-1.5 font-condensed text-xs font-bold uppercase tracking-[0.16em] text-navy"
                  >
                    {colour}
                  </span>
                ))}
                <span className="border border-navy/20 bg-white px-3 py-1.5 font-condensed text-xs font-bold uppercase tracking-[0.16em] text-navy">
                  Est. {club.foundedYear}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="relative isolate overflow-hidden bg-navy py-14 text-white sm:py-20 lg:py-24">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -right-24 top-0 h-full w-1/3 -skew-x-12 bg-royal/35" />
          <div className="dot-grid absolute bottom-6 left-[4%] h-32 w-48 text-yellow/20" />
        </div>

        <div className="shell relative">
          <div data-reveal className="max-w-3xl">
            <p className="eyebrow text-yellow">
              <span aria-hidden="true" className="h-0.5 w-8 bg-yellow" />
              Milestones
            </p>
            <h2 className="display mt-4 text-[clamp(2.4rem,6vw,4.6rem)] text-white">
              The road <span className="serif-accent font-normal text-yellow">so far.</span>
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg">
              From a newly unveiled club in 2021 to a 2027 Nepal Football League campaign — the
              confirmed stops on the journey.
            </p>
          </div>

          <ol className="mt-9 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {club.milestones.map((milestone, index) => (
              <li
                key={`${milestone.year}-${milestone.title}`}
                data-reveal
                data-reveal-delay={String((index % 3) + 1)}
                className={
                  milestone.emphasis
                    ? "relative flex flex-col bg-yellow p-5 text-navy sm:p-6"
                    : "relative flex flex-col border border-white/15 bg-white/[0.04] p-5 text-white sm:p-6"
                }
              >
                <div className="flex items-start justify-between gap-3">
                  <p
                    className={
                      milestone.emphasis
                        ? "display text-5xl leading-none text-royal"
                        : "display text-5xl leading-none text-yellow"
                    }
                  >
                    {milestone.year}
                  </p>
                  <span
                    className={
                      milestone.emphasis
                        ? "font-condensed text-xs font-bold tracking-[0.18em] text-navy/50"
                        : "font-condensed text-xs font-bold tracking-[0.18em] text-white/35"
                    }
                  >
                    0{index + 1}
                  </span>
                </div>
                <h3
                  className={
                    milestone.emphasis
                      ? "display mt-5 text-2xl leading-none text-navy"
                      : "display mt-5 text-2xl leading-none text-white"
                  }
                >
                  {milestone.title}
                </h3>
                <p
                  className={
                    milestone.emphasis
                      ? "mt-2.5 text-sm leading-relaxed text-navy/75"
                      : "mt-2.5 text-sm leading-relaxed text-white/65"
                  }
                >
                  {milestone.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Honours */}
      <section className="relative isolate overflow-hidden bg-yellow py-14 text-navy sm:py-20 lg:py-24">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -left-20 bottom-0 h-72 w-72 rotate-12 bg-white/25" />
          <div className="dot-grid absolute right-6 top-6 h-32 w-44 text-navy/20" />
        </div>

        <div className="shell relative">
          <div data-reveal className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                Honours &amp; record
              </p>
              <h2 className="display mt-4 text-[clamp(2.4rem,6vw,4.6rem)] text-navy">
                The record <span className="serif-accent font-normal text-royal">so far.</span>
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-navy/75 sm:text-base lg:text-right">
              Two Nepal Super League runners-up finishes and a third-place season. No league
              title yet — and that is the one still on the list.
            </p>
          </div>

          <div className="mt-9 grid gap-5 md:grid-cols-3">
            {club.honours.map((honour, index) => (
              <article
                key={`${honour.competition}-${honour.result}`}
                data-reveal
                data-reveal-delay={String((index % 3) + 1)}
                className="flex flex-col border-2 border-navy bg-white p-5 shadow-[6px_6px_0_0_#07112B] sm:p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="flex h-11 w-11 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                    {honour.result.toLowerCase().includes("third") ? (
                      <Star className="h-5 w-5" />
                    ) : (
                      <Trophy className="h-5 w-5" />
                    )}
                  </span>
                  <span className="font-condensed text-[0.68rem] font-bold uppercase tracking-[0.16em] text-royal">
                    {honour.competition}
                  </span>
                </div>
                <p className="display mt-6 text-[2.2rem] leading-[0.92] text-navy sm:text-[2.5rem]">
                  {honour.years.join(" · ")}
                </p>
                <h3 className="display mt-2 text-2xl leading-none text-royal sm:text-[1.8rem]">
                  {honour.result}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-navy/65">{honour.note}</p>
              </article>
            ))}

            <article
              data-reveal
              data-reveal-delay="1"
              className="relative flex flex-col overflow-hidden border-2 border-navy bg-navy p-5 text-white shadow-[6px_6px_0_0_#104B8F] sm:p-6"
            >
              <BrushStripes className="pointer-events-none absolute -bottom-5 right-4 h-28 w-20 rotate-[8deg] text-yellow/80" />
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center bg-white/10 text-yellow" aria-hidden="true">
                  <Flag className="h-5 w-5" />
                </span>
                <span className="font-condensed text-[0.68rem] font-bold uppercase tracking-[0.16em] text-yellow">
                  League title
                </span>
              </div>
              <p className="display mt-6 text-[2.2rem] leading-[0.92] text-white sm:text-[2.5rem]">
                Still to come.
              </p>
              <h3 className="display mt-2 text-2xl leading-none text-yellow sm:text-[1.8rem]">
                No title yet
              </h3>
              <p className="relative mt-3 max-w-[85%] text-sm leading-relaxed text-white/65">
                Dhangadhi FC have not won a league title. The first one remains the target.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Backers & partners */}
      <section className="bg-white py-14 sm:py-20 lg:py-24">
        <div className="shell grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div data-reveal className="lg:col-span-7">
            <p className="eyebrow text-royal">
              <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
              Backers &amp; partners
            </p>
            <h2 className="display mt-4 text-[clamp(2.4rem,5.6vw,4.4rem)] text-navy">
              Who stands <span className="serif-accent font-normal text-royal">behind us.</span>
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-navy/70 sm:text-lg">
              Backers support the club. Sponsors take a place on the kit and around the team —
              and that roster is still open.
            </p>

            <ul className="mt-8 space-y-3">
              {club.backers.map((backer) => (
                <li
                  key={backer.name}
                  className="border-2 border-navy/10 bg-white p-5 transition-colors hover:border-navy sm:p-6"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                    <div className="flex items-start gap-4">
                      {(backer as { image_url?: string | null }).image_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={String((backer as { image_url?: string | null }).image_url)}
                          alt={backer.name}
                          className="h-14 w-14 shrink-0 rounded-full object-cover border border-navy/15"
                        />
                      )}
                      <div>
                        <h3 className="display text-[1.65rem] leading-none text-navy sm:text-[1.9rem]">
                          {backer.name}
                        </h3>
                        <p className="mt-2 max-w-lg text-sm leading-relaxed text-navy/65 sm:text-[0.98rem]">
                          {backer.description}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 self-start border border-royal/25 bg-yellow px-3 py-1.5 font-condensed text-[0.68rem] font-bold uppercase tracking-[0.14em] text-navy">
                      {backer.relationship}
                      {backer.since ? ` · ${backer.since}` : ""}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div data-reveal data-reveal-delay="1" className="lg:col-span-5">
            <div className="relative overflow-hidden bg-navy p-6 text-white sm:p-8 lg:sticky lg:top-24">
              <BrushStripes className="pointer-events-none absolute -bottom-6 -right-2 h-44 w-28 rotate-[10deg] text-yellow/85" />
              <div aria-hidden="true" className="dot-grid pointer-events-none absolute inset-0 text-white/10" />
              <div className="relative">
                <span className="inline-flex items-center gap-2 bg-yellow px-3 py-1.5 font-condensed text-[0.7rem] font-extrabold uppercase tracking-[0.16em] text-navy">
                  <Handshake className="h-4 w-4" aria-hidden="true" />
                  Sponsor roster open
                </span>
                <h3 className="display mt-6 text-[clamp(2.6rem,5vw,3.8rem)] leading-[0.88] text-white">
                  Become a <span className="block text-yellow">partner.</span>
                </h3>
                <p className="mt-5 max-w-sm text-[0.98rem] leading-relaxed text-white/70">
                  {club.sponsors.length > 0
                    ? "Interested in partnering with Far-West football? Start a conversation with the club."
                    : "No sponsors have been announced yet. If your brand wants to back Far-West football, start the conversation with the club."}
                </p>
                <Link href="/contact?topic=partnership" className="btn btn-yellow mt-7">
                  Become a partner
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <p className="mt-5 font-condensed text-xs font-semibold uppercase tracking-[0.14em] text-white/45">
                  Partnerships · 2027 campaign
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      {club.sponsors.length > 0 && (
        <section className="border-t-2 border-navy/10 bg-white py-14 sm:py-20">
          <div className="shell">
            <p className="eyebrow text-royal">
              <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
              Partners
            </p>
            <h2 className="display mt-4 text-[clamp(2.2rem,5vw,3.6rem)] text-navy">
              Club <span className="serif-accent font-normal text-royal">sponsors</span>
            </h2>
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {club.sponsors.map((sponsor, index) => (
                <div
                  key={`${sponsor.name ?? "sponsor"}-${index}`}
                  className="flex flex-col items-center justify-center gap-3 border-2 border-navy/10 bg-white p-6 text-center transition-colors hover:border-navy"
                >
                  {(sponsor as { image_url?: string | null }).image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={String((sponsor as { image_url?: string | null }).image_url)}
                      alt={sponsor.name}
                      className="h-20 w-auto max-w-full object-contain"
                    />
                  )}
                  <span className="font-condensed text-base font-bold uppercase tracking-wider text-navy">
                    {sponsor.name}
                  </span>
                  {(sponsor as { tier?: string | null }).tier && (
                    <span className="font-condensed text-xs font-semibold uppercase tracking-widest text-royal">
                      {String((sponsor as { tier?: string | null }).tier)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-royal text-white">
        <div data-reveal className="shell flex flex-col gap-6 py-10 sm:py-12 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="eyebrow text-yellow">Next</p>
            <h2 className="display mt-2 text-[clamp(2rem,5vw,3.4rem)] text-white">
              Meet the 2027 squad.
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/squad" className="btn btn-yellow">
              View squad
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/shop" className="btn btn-outline-light">
              Shop the kit
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
