import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrushStripes } from "@/components/BrushStripes";

const QUICK_LINKS = [
  { href: "/club", label: "Club" },
  { href: "/squad", label: "Squad" },
  { href: "/fixtures", label: "Fixtures & Results" },
  { href: "/news", label: "News" },
  { href: "/shop", label: "Shop" },
];

export default function NotFound() {
  return (
    <section className="relative isolate overflow-hidden bg-navy text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-24 -top-24 h-[32rem] w-[32rem] rotate-[24deg] bg-royal/60" />
        <div className="diag-lines absolute right-0 top-0 h-full w-[45%] text-white/10 [mask-image:linear-gradient(to_left,black,transparent)]" />
        <span className="display pointer-events-none absolute -bottom-10 right-[-0.04em] select-none text-[42vw] leading-none text-white/[0.05] lg:text-[26rem]">
          404
        </span>
        <BrushStripes className="absolute bottom-10 right-6 hidden h-56 w-36 rotate-[8deg] text-yellow/90 sm:block lg:right-20" />
      </div>

      <div className="shell relative py-16 sm:py-24 lg:py-28">
        <p className="eyebrow text-yellow">
          <span aria-hidden="true" className="h-0.5 w-8 bg-yellow" />
          Error 404 · Page not found
        </p>
        <h1 className="display mt-4 text-[clamp(3.2rem,12vw,8.5rem)]">
          Off the <br />
          <span className="serif-accent font-normal text-yellow">pitch.</span>
        </h1>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
          This page has gone wide of the post. It may have moved, or the link may be mistyped.
          Try one of these instead.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="btn btn-yellow">
            Back to home
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/shop" className="btn btn-outline-light">
            Visit the club store
          </Link>
        </div>

        <nav aria-label="Helpful links" className="mt-10 border-t border-white/15 pt-6">
          <ul className="flex flex-wrap gap-x-6 gap-y-3">
            {QUICK_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="font-condensed text-sm font-bold uppercase tracking-[0.14em] text-white/65 transition-colors hover:text-yellow"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
