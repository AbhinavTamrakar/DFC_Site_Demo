import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CreditCard,
  LockKeyhole,
  MapPin,
  Truck,
} from "lucide-react";
import { ArticleCard } from "@/components/ArticleCard";
import { BrushStripes } from "@/components/BrushStripes";
import { EmptyState } from "@/components/EmptyState";
import { PlayerSilhouette } from "@/components/PlayerSilhouette";
import { ProductCard } from "@/components/ProductCard";
import { ResultCard } from "@/components/ResultCard";
import { TickerBand } from "@/components/TickerBand";
import { formatNpr } from "@/lib/format";
import { api } from "@/lib/services";
import type { Player, Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [club, squad, results, schedule, news, products] = await Promise.all([
    api.club.getClub(),
    api.squad.getSquad(),
    api.matches.getResults(),
    api.matches.getUpcomingSchedule().catch(() => ({
      competition: "Nepal Football League",
      season: 2027,
      status: "Fixtures TBA",
      message: "Upcoming fixtures will be announced soon.",
    })),
    api.news.listNews(),
    api.shop.listProducts(),
  ]);

  const players = squad.filter((player) => !["Coach", "Staff"].includes(player.role));
  const marquee = players.find((player) => player.role === "Marquee");
  const cityStar = players.find((player) => player.role === "City star");
  const featuredProduct = products.find((product) => product.featured) ?? products[0];
  const otherProducts = featuredProduct
    ? products.filter((product) => product.id !== featuredProduct.id).slice(0, 4)
    : [];
  const latestNews = news.slice(0, 3);

  const wins = results.filter((result) => result.outcome === "W").length;
  const draws = results.filter((result) => result.outcome === "D").length;
  const losses = results.filter((result) => result.outcome === "L").length;
  const resultSeason = results[0]?.season ?? 2025;

  return (
    <>
      {/* ================================================================ */}
      {/* HERO                                                             */}
      {/* ================================================================ */}
      <section className="relative isolate overflow-hidden bg-navy text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="ambient-glow absolute -left-40 top-1/3 h-[34rem] w-[34rem] rounded-full bg-royal/25 blur-3xl" />
          <div className="ambient-drift absolute right-[-12%] top-0 hidden h-full w-[50%] -skew-x-12 bg-royal/45 lg:block" />
          <div className="diag-lines diag-flow absolute right-0 top-0 hidden h-full w-[44%] text-white/10 [mask-image:linear-gradient(to_left,black,transparent)] lg:block" />
          <div className="dot-grid ambient-drift-reverse absolute left-[3%] top-8 h-36 w-44 text-yellow/25" />
          <div className="absolute bottom-0 left-0 h-1.5 w-40 bg-yellow sm:w-56" />
        </div>

        <div className="shell relative grid gap-12 pb-16 pt-10 sm:pb-20 sm:pt-14 lg:min-h-[calc(100svh-100px)] lg:grid-cols-12 lg:items-center lg:gap-8 lg:pb-24 lg:pt-16">
          <div className="lg:col-span-7">
            <p className="eyebrow enter-rise text-yellow" data-enter="1">
              <span aria-hidden="true" className="h-0.5 w-8 bg-yellow" />
              Dhangadhi · Sudurpashchim · Nepal
            </p>
            <h1
              className="display enter-rise mt-5 text-[clamp(2.65rem,11.4vw,7.2rem)] text-white"
              data-enter="2"
            >
              The Far-West&apos;s own <span className="text-yellow">club.</span>
            </h1>
            <p
              className="enter-rise mt-6 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg"
              data-enter="3"
            >
              {club.summary}
            </p>

            <div className="enter-rise mt-8 flex flex-wrap gap-3" data-enter="4">
              <Link href="/shop" className="btn btn-yellow">
                Shop the collection
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/club" className="btn btn-outline-light">
                Explore the club
              </Link>
            </div>

            <dl
              className="enter-rise mt-10 grid max-w-xl grid-cols-3 gap-4 border-t border-white/15 pt-6 sm:gap-6"
              data-enter="5"
            >
              <div>
                <dt className="font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-white/50">
                  Founded
                </dt>
                <dd className="display mt-1 text-3xl text-yellow sm:text-4xl">{club.foundedYear}</dd>
              </div>
              <div>
                <dt className="font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-white/50">
                  NSL runners-up
                </dt>
                <dd className="display mt-1 text-3xl text-white sm:text-4xl">
                  2<span className="text-yellow">×</span>
                </dd>
                <dd className="mt-1 font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/45">
                  2021 · 2023
                </dd>
              </div>
              <div>
                <dt className="font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-white/50">
                  Next campaign
                </dt>
                <dd className="display mt-1 text-3xl text-white sm:text-4xl">
                  NFL <span className="text-yellow">{schedule.season}</span>
                </dd>
                <dd className="mt-1 font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/45">
                  Fixtures TBA
                </dd>
              </div>
            </dl>
          </div>

          <div className="enter-rise lg:col-span-5" data-enter="4">
            <HeroPoster imageUrl={(club as { hero_image_url?: string | null }).hero_image_url} />
          </div>
        </div>
      </section>

      {/* Ticker */}
      <div className="border-b-2 border-navy bg-yellow py-3 font-display text-[1.3rem] uppercase tracking-wide text-navy sm:py-3.5 sm:text-[1.7rem]">
        <TickerBand
          items={[
            "NFL 2027 preparations underway",
            "Fixtures to be announced",
            "Home ground to be announced",
            "Become a partner",
          ]}
        />
      </div>

      {/* ================================================================ */}
      {/* RESULTS                                                          */}
      {/* ================================================================ */}
      <section className="bg-white py-14 sm:py-20 lg:py-24">
        <div className="shell">
          <div data-reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                On the pitch
              </p>
              <h2 className="display mt-3 text-[clamp(2.3rem,6vw,4.5rem)] text-navy">
                {resultSeason} league stage{" "}
                <span className="serif-accent block font-normal text-royal sm:inline">the record</span>
              </h2>
            </div>
            <div className="flex flex-col items-start gap-3 md:items-end">
              {results.length > 0 ? (
                <p className="font-condensed text-sm font-bold uppercase tracking-[0.14em] text-navy/55">
                  {results.length} played · {wins} won · {draws} drawn · {losses} lost
                </p>
              ) : null}
              <Link
                href="/fixtures"
                className="group inline-flex items-center gap-1.5 font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-royal transition-colors hover:text-navy"
              >
                All fixtures &amp; results
                <ArrowUpRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          {results.length > 0 ? (
            <>
              <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                {results.map((result) => (
                  <ResultCard key={result.id} result={result} />
                ))}
              </div>
              <p className="mt-6 max-w-3xl text-sm leading-relaxed text-navy/55">
                Dhangadhi FC finished third in {resultSeason} and are still chasing a first league
                title. Every score lists Dhangadhi first.
              </p>
            </>
          ) : (
            <EmptyState
              className="mt-8"
              eyebrow="Results"
              title="No results to show"
              description="League results will appear here once they are available from the club."
              icon={<ArrowUpRight className="h-6 w-6" />}
            />
          )}
        </div>
      </section>

      {/* ================================================================ */}
      {/* MARQUEE                                                          */}
      {/* ================================================================ */}
      {marquee ? (
        <section className="relative isolate overflow-hidden bg-navy py-14 text-white sm:py-20 lg:py-24">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <div className="ambient-drift absolute inset-y-0 right-0 w-[58%] -skew-x-6 bg-royal/35" />
            <div className="dot-grid ambient-drift-reverse absolute bottom-8 left-[3%] h-32 w-48 text-yellow/20" />
          </div>

          <div className="shell grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div data-reveal="left" className="order-2 lg:order-1 lg:col-span-7">
              <p className="eyebrow text-yellow">
                <span aria-hidden="true" className="h-0.5 w-8 bg-yellow" />
                Our marquee
              </p>
              <h2 className="display mt-4 text-[clamp(3rem,9vw,6.6rem)] text-white">
                {marquee.name.split(" ")[0]}{" "}
                <span className="block text-yellow">
                  {marquee.name.split(" ").slice(1).join(" ")}
                </span>
              </h2>
              <p className="serif-accent mt-4 text-2xl text-white/80 sm:text-3xl">
                a defender from Jhapa.
              </p>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
                {marquee.name} is the marquee player in Dhangadhi FC&apos;s 2027 squad. Born in
                Jhapa in {marquee.birthYear ?? 1993}, he is part of the 22-player group preparing
                for the Nepal Football League.
              </p>

              <ul className="mt-6 flex flex-wrap gap-2">
                {(marquee.position ? [marquee.position] : []).concat(
                  marquee.birthYear ? [`Born ${marquee.birthYear}`] : [],
                  marquee.birthplace ? [marquee.birthplace] : [],
                ).map((item) => (
                  <li
                    key={item}
                    className="border border-white/20 px-3 py-1.5 font-condensed text-[0.78rem] font-bold uppercase tracking-[0.14em] text-white/80"
                  >
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/squad" className="btn btn-yellow">
                  Meet the 2027 squad
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/news/devendra-tamang-marquee-2027" className="btn btn-outline-light">
                  Read the sample story
                </Link>
              </div>
            </div>

            <div
              data-reveal="zoom"
              data-reveal-delay="1"
              className="order-1 lg:order-2 lg:col-span-5"
            >
              <MarqueeArt player={marquee} />
            </div>
          </div>
        </section>
      ) : null}

      {/* ================================================================ */}
      {/* SQUAD                                                            */}
      {/* ================================================================ */}
      <section className="relative isolate overflow-hidden bg-yellow py-14 text-navy sm:py-20 lg:py-24">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="ambient-drift absolute -right-24 top-0 h-full w-1/3 rotate-12 bg-white/25" />
          <div className="dot-grid ambient-drift-reverse absolute bottom-6 left-[44%] h-40 w-52 text-navy/20" />
        </div>

        <div className="shell grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div data-reveal="tilt" className="lg:col-span-5">
            {cityStar ? (
              <CityStarCard player={cityStar} />
            ) : (
              <EmptyState
                eyebrow="Squad"
                title="Squad list coming soon"
                description="The 2027 squad will appear here once it is available."
                icon={<ArrowRight className="h-6 w-6" />}
              />
            )}
          </div>

          <div data-reveal="right" data-reveal-delay="1" className="lg:col-span-7">
            <p className="eyebrow text-royal">
              <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
              The 2027 squad
            </p>
            <h2 className="display mt-4 text-[clamp(2.8rem,7vw,5.4rem)] text-navy">
              <span className="text-royal">{players.length || 22}</span> players.
              <br />
              One badge.
            </h2>
            <p className="serif-accent mt-4 text-2xl text-navy/85 sm:text-3xl">
              one marquee, one city star, twenty-two names.
            </p>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-navy/75 sm:text-lg">
              A full 22-player squad is in place for the 2027 campaign, led by marquee player{" "}
              {marquee?.name ?? "Devendra Tamang"} and city star {cityStar?.name ?? "Tikendra Singh Thapa"}.
            </p>

            {players.length > 0 ? (
              <ul className="mt-6 flex flex-wrap gap-x-2 gap-y-2.5" aria-label="2027 squad names">
                {players.slice(0, 12).map((player) => (
                  <li
                    key={player.id}
                    className="border border-navy/25 px-2.5 py-1 font-condensed text-sm font-semibold uppercase tracking-wide text-navy"
                  >
                    {player.name}
                  </li>
                ))}
                {players.length > 12 ? (
                  <li className="bg-navy px-2.5 py-1 font-condensed text-sm font-semibold uppercase tracking-wide text-yellow">
                    + {players.length - 12} more
                  </li>
                ) : null}
              </ul>
            ) : null}

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/squad" className="btn btn-navy">
                View the full squad
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/fixtures" className="btn btn-outline-dark">
                NFL 2027 fixtures
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* STORE                                                            */}
      {/* ================================================================ */}
      <section className="bg-white py-14 sm:py-20 lg:py-24">
        <div className="shell">
          <div data-reveal className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                Club store · Demo
              </p>
              <h2 className="display mt-3 text-[clamp(2.4rem,6.2vw,4.8rem)] text-navy">
                Wear the <span className="serif-accent font-normal text-royal">badge.</span>
              </h2>
            </div>
            <div className="md:max-w-xs md:text-right">
              <p className="text-[0.98rem] leading-relaxed text-navy/65">
                Jerseys and merch only — no tickets. Apparel comes in sizes S to XXL.
              </p>
              <Link
                href="/shop"
                className="group mt-3 inline-flex items-center gap-1.5 font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-royal transition-colors hover:text-navy"
              >
                Shop all products
                <ArrowUpRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          {featuredProduct ? (
            <>
              <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:gap-8">
                <div data-reveal="zoom" className="lg:col-span-6 xl:col-span-7">
                  <StoreFeature product={featuredProduct} />
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-8 lg:col-span-6 lg:content-center xl:col-span-5">
                  {otherProducts.map((product) => (
                    <ProductCard key={product.id} product={product} dense />
                  ))}
                </div>
              </div>

              <ul data-reveal className="mt-10 grid gap-4 border-t-2 border-navy/10 pt-6 sm:grid-cols-3 sm:gap-6">
                <li className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                    <Truck className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-condensed text-sm font-extrabold uppercase tracking-[0.12em]">
                      Delivery
                    </p>
                    <p className="mt-0.5 text-sm leading-snug text-navy/65">
                      Free inside Kathmandu Valley. Rs 200 elsewhere in Nepal (demo).
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                    <CreditCard className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-condensed text-sm font-extrabold uppercase tracking-[0.12em]">
                      Payment
                    </p>
                    <p className="mt-0.5 text-sm leading-snug text-navy/65">
                      eSewa, Khalti or Cash on Delivery. Online payments are demo only.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                    <LockKeyhole className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-condensed text-sm font-extrabold uppercase tracking-[0.12em]">
                      Always private
                    </p>
                    <p className="mt-0.5 text-sm leading-snug text-navy/65">
                      We never ask for a wallet PIN, OTP or password.
                    </p>
                  </div>
                </li>
              </ul>
            </>
          ) : (
            <EmptyState
              className="mt-8"
              eyebrow="Club store"
              title="The store is being stocked"
              description="Products will appear here as soon as they are available from the club."
              icon={<ArrowRight className="h-6 w-6" />}
              action={
                <Link href="/shop" className="btn btn-navy">
                  Visit the store
                </Link>
              }
            />
          )}
        </div>
      </section>

      {/* ================================================================ */}
      {/* NEWS                                                             */}
      {/* ================================================================ */}
      <section className="relative isolate overflow-hidden bg-royal py-14 text-white sm:py-20 lg:py-24">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="ambient-drift absolute -left-24 bottom-0 h-80 w-80 rotate-12 bg-navy/30" />
          <div className="dot-grid ambient-drift-reverse absolute right-[4%] top-8 h-32 w-44 text-yellow/25" />
          <BrushStripes className="float-soft absolute right-6 top-10 hidden h-36 w-24 rotate-[10deg] text-yellow/70 lg:block" />
        </div>

        <div className="shell">
          <div data-reveal className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow text-yellow">
                <span aria-hidden="true" className="h-0.5 w-8 bg-yellow" />
                Newsroom
              </p>
              <h2 className="display mt-3 text-[clamp(2.4rem,6.2vw,4.8rem)] text-white">
                Latest stories{" "}
                <span className="serif-accent block font-normal text-yellow sm:inline">
                  sample edition
                </span>
              </h2>
            </div>
            <Link href="/news" className="btn btn-yellow self-start md:self-auto">
              All news
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {latestNews.length > 0 ? (
            <>
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                {latestNews.map((article) => (
                  <ArticleCard key={article.slug} article={article} />
                ))}
              </div>
              <p data-reveal className="mt-6 flex max-w-3xl items-start gap-2 text-sm leading-relaxed text-white/65">
                <span className="mt-0.5 shrink-0 bg-yellow px-2 py-0.5 font-condensed text-[0.66rem] font-extrabold uppercase tracking-[0.14em] text-navy">
                  Sample
                </span>
                Every story in this demo is sample editorial content, not official club news.
              </p>
            </>
          ) : (
            <EmptyState
              className="mt-8"
              tone="dark"
              eyebrow="Newsroom"
              title="No stories yet"
              description="Club stories will appear here as soon as they are published."
              action={
                <Link href="/news" className="btn btn-yellow">
                  Visit the newsroom
                </Link>
              }
            />
          )}
        </div>
      </section>

      {/* ================================================================ */}
      {/* BACKERS & PARTNERS                                               */}
      {/* ================================================================ */}
      <section className="relative isolate overflow-hidden bg-navy py-14 text-white sm:py-20 lg:py-24">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-x-0 bottom-0 h-40 bg-royal/25" />
          <div className="diag-lines absolute left-0 top-0 h-full w-1/4 text-white/[0.06]" />
        </div>

        <div className="shell grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div data-reveal="left" className="lg:col-span-5">
            <p className="eyebrow text-yellow">
              <span aria-hidden="true" className="h-0.5 w-8 bg-yellow" />
              Backed for 2027
            </p>
            <h2 className="display mt-4 text-[clamp(2.5rem,5.8vw,4.6rem)] text-white">
              The people behind the <span className="text-yellow">badge.</span>
            </h2>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-white/70 sm:text-lg">
              Dhangadhi FC was unveiled under Go Dreamers Pvt. Ltd. Since 2026, Sudurpashchim
              Sports Ventures and Kantipur Media Group have backed the club.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/contact?topic=partnership" className="btn btn-yellow">
                Become a partner
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/club" className="btn btn-outline-light">
                About the club
              </Link>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-7">
            {club.backers.map((backer, index) => (
              <div
                key={backer.name}
                data-reveal
                data-reveal-delay={String((index % 3) + 1)}
                className="flex flex-col gap-4 border border-white/12 bg-white/[0.04] p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-6"
              >
                <div className="flex items-start gap-4">
                  <span className="pt-1 font-condensed text-xs font-bold tracking-[0.18em] text-yellow/70">
                    0{index + 1}
                  </span>
                  {(backer as { image_url?: string | null }).image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={String((backer as { image_url?: string | null }).image_url)}
                      alt={backer.name}
                      className="h-14 w-14 shrink-0 rounded-full object-cover border border-white/20"
                    />
                  )}
                  <div>
                    <h3 className="display text-2xl leading-none text-white sm:text-[1.8rem]">
                      {backer.name}
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-white/60">
                      {backer.description}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 self-start border border-yellow/40 px-3 py-1.5 font-condensed text-[0.68rem] font-bold uppercase tracking-[0.14em] text-yellow sm:self-center">
                  {backer.relationship}
                  {backer.since ? ` · ${backer.since}` : ""}
                </span>
              </div>
            ))}

            {club.sponsors.length > 0 ? (
              <div className="border border-white/15 bg-white/[0.04] p-5 sm:p-6">
                <p className="font-condensed text-xs font-extrabold uppercase tracking-[0.18em] text-yellow mb-4">
                  Club Sponsors
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {club.sponsors.map((sponsor, index) => (
                    <div
                      key={`${sponsor.name ?? "sponsor"}-${index}`}
                      className="flex flex-col justify-center border border-white/10 bg-white/[0.03] px-4 py-3"
                    >
                      <span className="font-condensed text-sm font-bold uppercase tracking-wider text-white">
                        {sponsor.name}
                      </span>
                      {(sponsor as { tier?: string | null }).tier && (
                        <span className="mt-0.5 text-[11px] uppercase tracking-wider text-yellow/80">
                          {String((sponsor as { tier?: string | null }).tier)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div
                data-reveal="zoom"
                className="relative overflow-hidden border-2 border-dashed border-navy bg-yellow p-5 text-navy sm:p-6"
              >
                <BrushStripes className="float-soft pointer-events-none absolute -bottom-4 right-4 h-24 w-16 rotate-[8deg] text-royal/25" />
                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-condensed text-xs font-extrabold uppercase tracking-[0.18em] text-royal">
                      Sponsor roster · Open
                    </p>
                    <p className="display mt-1.5 text-2xl leading-none sm:text-[1.9rem]">
                      No sponsors announced yet.
                    </p>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-navy/75">
                      There are no partner sponsors to announce for 2027. Your brand could be the
                      first on the yellow and blue.
                    </p>
                  </div>
                  <Link href="/contact?topic=partnership" className="btn btn-navy shrink-0">
                    Become a partner
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Local presentational pieces                                                */
/* -------------------------------------------------------------------------- */

function HeroPoster({ imageUrl }: { imageUrl?: string | null }) {
  return (
    <div className="relative mx-auto w-full max-w-[320px] px-3 pb-9 sm:max-w-[370px] lg:max-w-[400px]">
      <div
        aria-hidden="true"
        className="absolute inset-x-8 bottom-14 top-6 rotate-[4deg] border-2 border-yellow/60 bg-royal"
      />
      <div className="float-soft relative -rotate-[2deg] bg-yellow text-navy shadow-[12px_14px_0_0_rgba(7,17,43,0.55)]">
        <div className="flex items-center justify-between gap-2 px-5 pt-4 font-condensed text-[0.66rem] font-bold uppercase tracking-[0.18em] text-navy/75 sm:px-6 sm:pt-5">
          <span>Est. 2021</span>
          <span className="flex items-center gap-1">
            <MapPin className="h-3 w-3" aria-hidden="true" />
            Dhangadhi, Nepal
          </span>
        </div>

        <div className="relative mx-auto aspect-square w-[82%] max-w-[270px]">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt="Dhangadhi FC"
              className="h-full w-full object-contain"
            />
          ) : (
            <Image
              src="/images/crest.png"
              alt="Dhangadhi FC crest"
              fill
              priority
              sizes="(min-width: 1024px) 270px, 260px"
              className="object-contain"
            />
          )}
        </div>

        <div className="relative -mt-1 flex items-end justify-between gap-3 bg-navy px-5 pb-5 pt-4 text-white sm:px-6">
          <BrushStripes className="pointer-events-none absolute -top-14 right-5 h-24 w-14 rotate-[6deg] text-royal" />
          <div>
            <p className="font-condensed text-[0.65rem] font-bold uppercase tracking-[0.22em] text-yellow">
              Dhangadhi FC
            </p>
            <p className="serif-accent mt-1 text-[1.85rem] leading-none text-white sm:text-[2.1rem]">
              The Far-West&apos;s own
            </p>
          </div>
          <span className="display shrink-0 text-4xl leading-none text-yellow" aria-hidden="true">
            DFC
          </span>
        </div>
      </div>

      <div className="float-soft-delayed absolute -right-1 top-7 rotate-[5deg] bg-white px-3 py-2 text-navy shadow-[5px_5px_0_0_#07112B] sm:right-0 lg:-right-4">
        <p className="font-condensed text-[0.6rem] font-extrabold uppercase tracking-[0.16em] text-royal">
          Next campaign
        </p>
        <p className="display mt-0.5 text-xl leading-none">NFL 2027</p>
      </div>

      <div className="float-soft absolute -left-1 bottom-1 rotate-[-3deg] border-2 border-navy bg-white px-3 py-2 text-navy shadow-[4px_4px_0_0_#FED406]">
        <p className="font-condensed text-[0.6rem] font-extrabold uppercase tracking-[0.16em] text-royal">
          Nepal Super League
        </p>
        <p className="font-condensed text-sm font-bold uppercase tracking-wide">
          Runners-up <span className="text-royal">2021 · 2023</span>
        </p>
      </div>
    </div>
  );
}

function MarqueeArt({ player }: { player: Player }) {
  const initials = player.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="relative mx-auto w-full max-w-[360px] lg:max-w-[420px]">
      <div className="relative overflow-hidden border-2 border-yellow bg-navy shadow-[12px_12px_0_0_#FED406]">
        <div className="flex items-center justify-between gap-3 border-b border-white/15 px-5 py-3">
          <span className="font-condensed text-[0.7rem] font-bold uppercase tracking-[0.2em] text-yellow">
            Player card · 2027
          </span>
          <span className="bg-white/10 px-2.5 py-1 font-condensed text-[0.64rem] font-bold uppercase tracking-[0.16em] text-white/80">
            Marquee
          </span>
        </div>

        <div className="relative aspect-[4/5] overflow-hidden bg-gradient-to-b from-royal via-royal to-[#0B2C5A]">
          <div aria-hidden="true" className="dot-grid absolute inset-0 text-white/15" />
          <BrushStripes className="absolute right-5 top-7 h-36 w-24 rotate-[10deg] text-yellow/85 sm:right-7 sm:h-44 sm:w-28" />
          <span
            aria-hidden="true"
            className="display absolute left-4 top-2 text-[5.6rem] leading-none text-white/10 sm:text-[7rem]"
          >
            {initials}
          </span>
          <div className="absolute inset-x-0 bottom-0 top-5 mx-auto w-[88%]">
            <PlayerSilhouette jersey="yellow" imageUrl={(player as { image_url?: string | null }).image_url} alt={player.name} />
          </div>
        </div>

        <div className="flex items-end justify-between gap-3 bg-navy px-5 py-4">
          <div>
            <p className="display text-2xl leading-none text-white sm:text-[1.9rem]">{player.name}</p>
            <p className="mt-1.5 font-condensed text-[0.7rem] font-semibold uppercase tracking-[0.15em] text-white/55">
              {[player.position, player.birthYear ? `Born ${player.birthYear}` : null, player.birthplace]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <span className="display shrink-0 text-3xl leading-none text-yellow" aria-hidden="true">
            FC
          </span>
        </div>
      </div>

      <div className="absolute -bottom-4 -left-2 rotate-[-4deg] bg-yellow px-3 py-1.5 font-condensed text-xs font-extrabold uppercase tracking-[0.16em] text-navy shadow-[4px_4px_0_0_#07112B] sm:-left-4">
        Our marquee
      </div>
    </div>
  );
}

function CityStarCard({ player }: { player: Player }) {
  return (
    <div className="relative mx-auto max-w-[350px] lg:mx-0">
      <div aria-hidden="true" className="absolute inset-0 translate-x-3 translate-y-3 border-2 border-navy bg-white sm:translate-x-4 sm:translate-y-4" />
      <div className="relative overflow-hidden border-2 border-navy bg-navy text-white">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="font-condensed text-xs font-bold uppercase tracking-[0.2em] text-yellow">
            City star
          </span>
          <span className="font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-white/55">
            2027 squad
          </span>
        </div>

        <div className="relative aspect-[4/5] overflow-hidden bg-royal">
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-royal to-[#0B2A57]" />
          <div aria-hidden="true" className="dot-grid absolute inset-0 text-white/15" />
          <BrushStripes className="absolute right-5 top-6 h-32 w-20 rotate-[8deg] text-yellow/80" />
          <div className="absolute inset-x-0 bottom-0 top-5 mx-auto w-[86%]">
            <PlayerSilhouette jersey="yellow" imageUrl={(player as { image_url?: string | null }).image_url} alt={player.name} />
          </div>
        </div>

        <div className="bg-yellow px-4 py-4 text-navy">
          <p className="display text-2xl leading-none sm:text-[1.8rem]">{player.name}</p>
          <p className="mt-1.5 font-condensed text-xs font-bold uppercase tracking-[0.16em] text-navy/70">
            {[player.position, player.role].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>
    </div>
  );
}

function StoreFeature({ product }: { product: Product }) {
  return (
    <div className="group relative overflow-hidden border-2 border-navy bg-navy text-white">
      <div className="grid sm:grid-cols-2">
        <div className="sheen relative flex min-h-[270px] items-center justify-center overflow-hidden bg-white p-6 sm:min-h-[420px] sm:p-8">
          <div aria-hidden="true" className="absolute -right-10 -top-10 h-36 w-36 rotate-12 bg-yellow" />
          <div aria-hidden="true" className="dot-grid absolute bottom-5 left-5 h-24 w-32 text-royal/25" />
          <span className="absolute left-4 top-4 z-10 bg-navy px-2.5 py-1 font-condensed text-[0.66rem] font-extrabold uppercase tracking-[0.15em] text-yellow">
            Home kit
          </span>
          <Image
            src={product.imageUrl}
            alt={product.imageAlt}
            width={408}
            height={490}
            sizes="(min-width: 1024px) 280px, 70vw"
            className="relative z-10 h-auto w-[76%] max-w-[250px] object-contain drop-shadow-[0_18px_22px_rgba(7,17,43,0.18)] transition-transform duration-700 ease-out group-hover:-rotate-2 group-hover:scale-[1.08] sm:max-w-[270px]"
          />
        </div>

        <div className="relative flex flex-col justify-between p-5 sm:p-6 lg:p-7">
          <BrushStripes className="pointer-events-none absolute right-5 top-5 h-20 w-12 rotate-[8deg] text-yellow/80" />
          <div>
            <p className="eyebrow text-[0.66rem] text-yellow">Featured</p>
            <h3 className="display mt-3 max-w-[80%] text-[clamp(2rem,4vw,2.8rem)] leading-[0.9]">
              {product.name}
            </h3>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/65">
              {product.description}
            </p>
          </div>

          <div className="mt-8">
            <div className="flex items-end justify-between gap-3 border-t border-white/15 pt-4">
              <div>
                <p className="font-condensed text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-white/50">
                  Demo price
                </p>
                <p className="display mt-0.5 text-3xl leading-none text-yellow">
                  {formatNpr(product.price)}
                </p>
              </div>
              <p className="font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/55">
                Sizes S–XXL
              </p>
            </div>
            <Link href={`/shop/${product.slug}`} className="btn btn-yellow mt-4 w-full">
              Shop home jersey
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
