import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Info } from "lucide-react";
import { ArticleCard } from "@/components/ArticleCard";
import { BrushStripes } from "@/components/BrushStripes";
import { PageHero } from "@/components/PageHero";
import { formatDate } from "@/lib/format";
import { api } from "@/lib/services";
import type { NewsBlock } from "@/lib/types";

export const dynamic = "force-dynamic";

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const article = await api.news.getArticle(slug);
    if (!article) return { title: "Story not found" };
    return {
      title: `${article.title} (Sample)`,
      description: article.excerpt,
      openGraph: {
        title: article.title,
        description: article.excerpt,
        type: "article",
        images: [article.image.src],
      },
    };
  } catch {
    return { title: "News" };
  }
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await api.news.getArticle(slug);

  if (!article) notFound();

  const allNews = await api.news.listNews();
  const related = [
    ...allNews.filter((item) => item.slug !== article.slug && item.category === article.category),
    ...allNews.filter((item) => item.slug !== article.slug && item.category !== article.category),
  ].slice(0, 3);

  return (
    <>
      <PageHero
        tone="blue"
        eyebrow="Newsroom"
        crumbs={[
          { label: "Home", href: "/" },
          { label: "News", href: "/news" },
          { label: article.category },
        ]}
        title={article.title}
        description={article.excerpt}
        watermark={article.category.toUpperCase()}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-condensed text-sm font-semibold uppercase tracking-[0.14em] text-white/65">
          <span className="bg-yellow px-2.5 py-1 text-[0.7rem] font-extrabold tracking-[0.16em] text-navy">
            {article.isSample ? "Sample story" : "News"}
          </span>
          <span>{article.category}</span>
          <span aria-hidden="true" className="text-yellow">
            ·
          </span>
          <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
        </div>
      </PageHero>

      <article className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="shell">
          {article.isSample ? (
            <div className="mb-8 flex flex-col gap-3 border-2 border-navy bg-yellow p-4 text-navy sm:flex-row sm:items-start sm:gap-4 sm:p-5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center bg-navy text-yellow"
                aria-hidden="true"
              >
                <Info className="h-4 w-4" />
              </span>
              <div>
                <p className="font-condensed text-sm font-extrabold uppercase tracking-[0.14em]">
                  This is a sample article
                </p>
                <p className="mt-1 text-sm leading-relaxed text-navy/80">
                  Written for the Dhangadhi FC frontend demo. It is not official club news, and
                  no quotes or achievements have been invented beyond the confirmed club facts.
                </p>
              </div>
            </div>
          ) : null}

          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-8">
              <figure data-reveal className="relative overflow-hidden border-2 border-navy bg-royal">
                <div className="relative aspect-[16/10] w-full sm:aspect-[16/9]">
                  <Image
                    src={article.image.src}
                    alt={article.image.alt}
                    fill
                    priority
                    sizes="(min-width: 1024px) 66vw, 100vw"
                    className="object-cover"
                  />
                </div>
                <figcaption className="flex items-start justify-between gap-4 border-t-2 border-navy bg-navy px-4 py-3 font-condensed text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-white/65">
                  <span>{article.image.alt}</span>
                  <span className="shrink-0 bg-yellow px-2 py-0.5 text-[0.66rem] font-extrabold tracking-[0.14em] text-navy">
                    Sample
                  </span>
                </figcaption>
              </figure>

              <div data-reveal className="mt-9 max-w-2xl">
                <p className="serif-accent text-2xl leading-snug text-royal sm:text-[1.7rem]">
                  {article.excerpt}
                </p>
                <div className="mt-7 space-y-5">
                  {article.body.map((block, index) => (
                    <ArticleBlock key={index} block={block} />
                  ))}
                </div>
              </div>

              <div data-reveal className="mt-10 flex flex-col gap-4 border-t-2 border-navy/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <Link
                  href="/news"
                  className="inline-flex items-center gap-2 font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-royal transition-colors hover:text-navy"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  All stories
                </Link>
                <Link href="/shop" className="btn btn-navy">
                  Shop the collection
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <aside className="lg:col-span-4">
              <div className="space-y-5 lg:sticky lg:top-24">
                <div data-reveal className="relative overflow-hidden border-2 border-navy bg-navy p-5 text-white sm:p-6">
                  <BrushStripes className="pointer-events-none absolute -bottom-5 right-4 h-28 w-16 rotate-[8deg] text-yellow/80" />
                  <div className="relative">
                    <p className="font-condensed text-xs font-bold uppercase tracking-[0.2em] text-yellow">
                      Filed under
                    </p>
                    <p className="display mt-2 text-3xl leading-none text-white">{article.category}</p>
                    <dl className="mt-5 space-y-3 border-t border-white/15 pt-4 text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="font-condensed font-semibold uppercase tracking-[0.13em] text-white/50">
                          Published
                        </dt>
                        <dd className="text-white/85">{formatDate(article.publishedAt)}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="font-condensed font-semibold uppercase tracking-[0.13em] text-white/50">
                          Status
                        </dt>
                        <dd>
                          <span className="bg-yellow px-2 py-0.5 font-condensed text-[0.68rem] font-extrabold uppercase tracking-[0.14em] text-navy">
                            {article.isSample ? "Sample" : "Official"}
                          </span>
                        </dd>
                      </div>
                    </dl>
                    <Link href={`/news?category=${encodeURIComponent(article.category)}`} className="btn btn-yellow mt-6 w-full">
                      More {article.category} stories
                    </Link>
                  </div>
                </div>

                <div data-reveal data-reveal-delay="1" className="border-2 border-navy/10 bg-white p-5 text-sm leading-relaxed text-navy/65">
                  <p className="font-condensed text-xs font-extrabold uppercase tracking-[0.18em] text-royal">
                    Demo notice
                  </p>
                  <p className="mt-2">
                    This newsroom is part of a frontend demo. Sample stories are stored in the
                    mock data layer and can be replaced by a real backend later.
                  </p>
                </div>
              </div>
            </aside>
          </div>

          {related.length > 0 ? (
            <section className="mt-16 border-t-2 border-navy/10 pt-10" aria-labelledby="related-heading">
              <div data-reveal className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="eyebrow text-royal">
                    <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                    Keep reading
                  </p>
                  <h2 id="related-heading" className="display mt-3 text-[clamp(2rem,4.6vw,3.4rem)] text-navy">
                    Related <span className="serif-accent font-normal text-royal">stories.</span>
                  </h2>
                </div>
                <Link
                  href="/news"
                  className="inline-flex items-center gap-1.5 self-start font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-royal transition-colors hover:text-navy sm:self-auto"
                >
                  All news
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                {related.map((item) => (
                  <ArticleCard key={item.slug} article={item} />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </article>
    </>
  );
}

function ArticleBlock({ block }: { block: NewsBlock }) {
  if (block.type === "heading") {
    return (
      <h2 className="display pt-3 text-[1.9rem] leading-none text-navy sm:text-[2.2rem]">
        {block.text}
      </h2>
    );
  }

  if (block.type === "bullets") {
    return (
      <ul className="space-y-2.5 border-l-4 border-yellow pl-5">
        {block.items.map((item, index) => (
          <li key={index} className="text-[1.02rem] leading-relaxed text-navy/80">
            {item}
          </li>
        ))}
      </ul>
    );
  }

  return <p className="text-[1.04rem] leading-relaxed text-navy/80 sm:text-[1.08rem]">{block.text}</p>;
}
