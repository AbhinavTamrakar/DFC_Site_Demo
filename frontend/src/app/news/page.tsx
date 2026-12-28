import type { Metadata } from "next";
import Link from "next/link";
import { Info, Newspaper } from "lucide-react";
import { ArticleCard } from "@/components/ArticleCard";
import { BrushStripes } from "@/components/BrushStripes";
import { EmptyState } from "@/components/EmptyState";
import { PageHero } from "@/components/PageHero";
import { isNewsCategory, NEWS_CATEGORIES } from "@/lib/catalog";
import { cn } from "@/lib/format";
import { api } from "@/lib/services";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "News",
  description:
    "Dhangadhi FC newsroom — sample stories about the club, the 2027 squad, matchdays and the demo club store.",
};

interface NewsPageProps {
  searchParams: Promise<{ category?: string | string[] }>;
}

export default async function NewsPage({ searchParams }: NewsPageProps) {
  const params = await searchParams;
  const rawCategory = Array.isArray(params.category) ? params.category[0] : params.category;
  const activeCategory = rawCategory && isNewsCategory(rawCategory) ? rawCategory : null;

  const articles = await api.news.listNews(activeCategory ?? undefined);
  const total = (await api.news.listNews()).length;

  const filters = [
    { value: null, label: "All", href: "/news" },
    ...NEWS_CATEGORIES.map((category) => ({
      value: category,
      label: category,
      href: `/news?category=${encodeURIComponent(category)}`,
    })),
  ];

  return (
    <>
      <PageHero
        tone="blue"
        eyebrow="Newsroom"
        crumbs={[{ label: "Home", href: "/" }, { label: "News" }]}
        title={
          <>
            Stories from the{" "}
            <span className="block text-yellow">Far-West.</span>
          </>
        }
        description="Club updates, squad notes, matchday reviews and store news. Every story in this demo is clearly labelled Sample."
        watermark="NEWS"
        aside={
          <div className="border border-white/20 bg-navy/55 p-5 backdrop-blur-sm sm:p-6">
            <div className="flex items-start gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center bg-yellow text-navy"
                aria-hidden="true"
              >
                <Info className="h-5 w-5" />
              </span>
              <div>
                <p className="font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-yellow">
                  Sample newsroom
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-white/70">
                  These articles are sample editorial content for the frontend demo. They are not
                  official club announcements.
                </p>
              </div>
            </div>
          </div>
        }
      />

      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="shell">
          <div data-reveal className="flex flex-col gap-6 border-b-2 border-navy/10 pb-7 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                {activeCategory ? `${activeCategory} stories` : "All stories"}
              </p>
              <h2 className="display mt-3 text-[clamp(2.2rem,5.4vw,4.2rem)] text-navy">
                {activeCategory ? (
                  <>
                    {activeCategory}{" "}
                    <span className="serif-accent font-normal text-royal">desk.</span>
                  </>
                ) : (
                  <>
                    The latest{" "}
                    <span className="serif-accent font-normal text-royal">sample edition.</span>
                  </>
                )}
              </h2>
            </div>
            <p className="font-condensed text-sm font-bold uppercase tracking-[0.14em] text-navy/50">
              {articles.length} {articles.length === 1 ? "story" : "stories"}
              {activeCategory ? ` · ${total} in total` : ""}
            </p>
          </div>

          <nav aria-label="News categories" className="mt-6">
            <ul className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              {filters.map((filter) => {
                const active = filter.value === activeCategory;
                return (
                  <li key={filter.label} className="shrink-0">
                    <Link
                      href={filter.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-flex h-11 items-center border-2 px-4 font-condensed text-sm font-extrabold uppercase tracking-[0.13em] transition-colors",
                        active
                          ? "border-navy bg-navy text-yellow"
                          : "border-navy/15 bg-white text-navy hover:border-navy hover:bg-yellow",
                      )}
                    >
                      {filter.label}
                      {filter.value === null ? (
                        <span
                          className={cn(
                            "ml-2 rounded-full px-1.5 text-[0.68rem] font-bold",
                            active ? "bg-yellow text-navy" : "bg-navy/10 text-navy/70",
                          )}
                        >
                          {total}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {articles.length > 0 ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {articles.map((article) => (
                <ArticleCard key={article.slug} article={article} />
              ))}
            </div>
          ) : (
            <EmptyState
              className="mt-8"
              eyebrow="Newsroom"
              title={
                activeCategory
                  ? `No ${activeCategory.toLowerCase()} stories yet`
                  : "No stories yet"
              }
              description={
                activeCategory
                  ? "There are no stories filed under this category right now. Try another desk or read all stories."
                  : "Club stories will appear here as soon as they are published."
              }
              icon={<Newspaper className="h-6 w-6" />}
              action={
                activeCategory ? (
                  <Link href="/news" className="btn btn-navy">
                    View all stories
                  </Link>
                ) : (
                  <Link href="/" className="btn btn-navy">
                    Back to home
                  </Link>
                )
              }
            />
          )}

          <div data-reveal className="relative mt-10 flex flex-col gap-4 overflow-hidden border-2 border-navy bg-yellow p-5 text-navy sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <BrushStripes className="pointer-events-none absolute -bottom-5 right-5 h-24 w-16 rotate-[8deg] text-royal/20" />
            <div className="relative max-w-2xl">
              <p className="font-condensed text-xs font-extrabold uppercase tracking-[0.18em] text-royal">
                A note on this newsroom
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-navy/80 sm:text-[0.98rem]">
                Stories marked Sample are illustrative demo content. They invent no quotes and no
                on-field achievements, and the club&apos;s official channels remain the source for
                real announcements.
              </p>
            </div>
            <Link href="/club" className="btn btn-navy relative shrink-0">
              About the club
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
