import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { NewsSummary } from "@/lib/types";

interface ArticleCardProps {
  article: NewsSummary;
  className?: string;
}

/** Editorial card for sample news stories. The "Sample" label is always rendered. */
export function ArticleCard({ article, className }: ArticleCardProps) {
  return (
    <article
      data-reveal
      className={`group relative flex h-full flex-col border-2 border-navy/10 bg-white transition-all duration-300 ease-out hover:-translate-y-1 hover:border-navy hover:shadow-[9px_9px_0_0_#FED406] ${className ?? ""}`}
    >
      <Link href={`/news/${article.slug}`} className="flex h-full flex-col">
        <div className="sheen relative aspect-[4/5] overflow-hidden bg-royal">
          <Image
            src={article.image.src}
            alt={article.image.alt}
            fill
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:-rotate-1 group-hover:scale-[1.09]"
          />
          <span className="absolute left-3 top-3 bg-yellow px-2.5 py-1 font-condensed text-[0.7rem] font-extrabold uppercase tracking-[0.15em] text-navy">
            {article.isSample ? "Sample" : "News"}
          </span>
          <span className="absolute bottom-3 right-3 bg-navy/90 px-2.5 py-1 font-condensed text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white">
            {article.category}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <time dateTime={article.publishedAt} className="label text-[0.66rem] text-navy/45">
            {formatDate(article.publishedAt)}
          </time>
          <h3 className="display mt-2 text-[1.45rem] leading-[0.98] text-navy transition-colors group-hover:text-royal sm:text-[1.6rem]">
            {article.title}
          </h3>
          <p className="mt-3 line-clamp-3 text-[0.95rem] leading-relaxed text-navy/65">
            {article.excerpt}
          </p>
          <span className="mt-5 inline-flex items-center gap-1.5 font-condensed text-sm font-extrabold uppercase tracking-[0.13em] text-royal">
            Read story
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </article>
  );
}
