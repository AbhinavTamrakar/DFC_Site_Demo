import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { BrushStripes } from "@/components/BrushStripes";
import { cn } from "@/lib/format";

export interface Crumb {
  label: string;
  href?: string;
}

interface PageHeroProps {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  crumbs?: Crumb[];
  children?: ReactNode;
  aside?: ReactNode;
  tone?: "navy" | "blue";
  watermark?: string;
  className?: string;
}

/**
 * Shared interior-page opener: deep navy, oversized condensed headline, optional
 * breadcrumb trail, aside slot and brush-stripe accents.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  crumbs,
  children,
  aside,
  tone = "navy",
  watermark,
  className,
}: PageHeroProps) {
  return (
    <section
      className={cn(
        "relative isolate overflow-hidden text-white",
        tone === "blue" ? "bg-royal" : "bg-navy",
        className,
      )}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div
          className={cn(
            "ambient-drift absolute -right-24 -top-32 h-[28rem] w-[28rem] rotate-[22deg]",
            tone === "blue" ? "bg-navy/60" : "bg-royal/60",
          )}
        />
        <div className="diag-lines diag-flow absolute right-0 top-0 h-full w-[46%] text-white/10 [mask-image:linear-gradient(to_left,black,transparent)]" />
        <div className="dot-grid ambient-drift-reverse absolute -bottom-8 left-[4%] h-40 w-56 text-yellow/25" />
        <BrushStripes className="float-soft absolute -bottom-8 right-5 hidden h-52 w-32 rotate-[8deg] text-yellow/90 sm:block lg:right-10 lg:h-64 lg:w-40" />
        <div className="absolute bottom-0 left-0 h-1.5 w-28 bg-yellow sm:w-40" />
        {watermark ? (
          <span className="display pointer-events-none absolute -bottom-8 right-[-0.03em] hidden select-none whitespace-nowrap text-[17vw] leading-none text-white/[0.045] md:block">
            {watermark}
          </span>
        ) : null}
      </div>

      <div className="shell relative py-11 sm:py-14 lg:py-20">
        {crumbs?.length ? (
          <nav aria-label="Breadcrumb" className="enter-rise mb-7" data-enter="1">
            <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 font-condensed text-[0.8rem] font-semibold uppercase tracking-[0.14em] text-white/55">
              {crumbs.map((crumb, index) => {
                const isLast = index === crumbs.length - 1;
                return (
                  <li key={`${crumb.label}-${index}`} className="flex items-center gap-1.5">
                    {crumb.href && !isLast ? (
                      <Link href={crumb.href} className="transition-colors hover:text-yellow">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className={isLast ? "text-white/85" : undefined} aria-current={isLast ? "page" : undefined}>
                        {crumb.label}
                      </span>
                    )}
                    {!isLast ? <ChevronRight className="h-3.5 w-3.5 text-yellow" aria-hidden="true" /> : null}
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : null}

        <div className="grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className={aside ? "lg:col-span-8" : "lg:col-span-10"}>
            <p className="eyebrow enter-rise text-yellow" data-enter="2">
              <span aria-hidden="true" className="h-0.5 w-8 bg-yellow" />
              {eyebrow}
            </p>
            <h1
              className="display enter-rise mt-4 text-[clamp(2.7rem,8.8vw,6.5rem)] text-white sm:mt-5"
              data-enter="3"
            >
              {title}
            </h1>
            {description ? (
              <div
                className="enter-rise mt-5 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg"
                data-enter="4"
              >
                {description}
              </div>
            ) : null}
            {children ? (
              <div className="enter-rise mt-7" data-enter="4">
                {children}
              </div>
            ) : null}
          </div>
          {aside ? (
            <div className="enter-rise lg:col-span-4" data-enter="4">
              {aside}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
