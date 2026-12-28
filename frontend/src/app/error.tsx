"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { BrushStripes } from "@/components/BrushStripes";

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Dhangadhi FC page error:", error);
  }, [error]);

  return (
    <section className="relative isolate overflow-hidden bg-navy text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-20 -top-24 h-[30rem] w-[30rem] rotate-[22deg] bg-royal/55" />
        <div className="diag-lines absolute right-0 top-0 h-full w-1/2 text-white/10" />
        <BrushStripes className="absolute bottom-6 right-6 h-48 w-32 rotate-[8deg] text-yellow/90 sm:right-16 sm:h-64 sm:w-40" />
      </div>

      <div className="shell relative py-16 sm:py-24 lg:py-28">
        <p className="eyebrow text-yellow">
          <span aria-hidden="true" className="h-0.5 w-8 bg-yellow" />
          Something went wrong
        </p>
        <h1 className="display mt-4 text-[clamp(3.4rem,13vw,8.5rem)]">
          Off <span className="serif-accent font-normal text-yellow">target.</span>
        </h1>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
          We couldn&apos;t load this part of the site. The service may be unavailable or the
          response was incomplete. Your bag has not been changed.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={() => retry()} className="btn btn-yellow">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
          <Link href="/" className="btn btn-outline-light">
            Back to home
          </Link>
        </div>
        {process.env.NODE_ENV === "development" ? (
          <pre className="mt-8 max-w-2xl overflow-x-auto border border-white/15 bg-black/25 p-4 text-xs text-white/60">
            {error.message}
          </pre>
        ) : null}
      </div>
    </section>
  );
}
