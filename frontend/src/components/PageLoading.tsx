import { cn } from "@/lib/format";

type LoadingVariant = "list" | "shop" | "detail" | "fixtures" | "squad";

interface PageLoadingProps {
  variant?: LoadingVariant;
  label?: string;
}

function Bar({ className }: { className?: string }) {
  return <div className={cn("animate-pulse bg-white/15", className)} />;
}

function Card({ className }: { className?: string }) {
  return <div className={cn("animate-pulse bg-navy/[0.07]", className)} />;
}

/**
 * Route-level loading skeleton with the same navy hero silhouette as real pages
 * to keep navigation calm on slow connections.
 */
export function PageLoading({ variant = "list", label = "Loading content" }: PageLoadingProps) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}…</span>
      <div className="relative overflow-hidden bg-navy">
        <div className="diag-lines pointer-events-none absolute right-0 top-0 h-full w-1/3 text-white/10" aria-hidden="true" />
        <div className="shell py-12 sm:py-16 lg:py-20">
          <Bar className="h-3 w-36" />
          <Bar className="mt-6 h-12 w-[85%] max-w-2xl sm:h-20" />
          <Bar className="mt-3 h-12 w-[62%] max-w-xl sm:h-20" />
          <Bar className="mt-7 h-4 w-full max-w-xl" />
          <Bar className="mt-2.5 h-4 w-4/5 max-w-lg" />
        </div>
      </div>

      <div className="shell py-12 sm:py-16">
        <div className="flex items-end justify-between gap-4">
          <div className="w-full max-w-md">
            <Bar className="h-3 w-24 bg-royal/30" />
            <Card className="mt-4 h-9 w-3/4" />
          </div>
          <Card className="hidden h-10 w-36 sm:block" />
        </div>

        {variant === "detail" ? (
          <div className="mt-9 grid gap-8 lg:grid-cols-12">
            <Card className="aspect-[4/5] w-full lg:col-span-5" />
            <div className="space-y-4 lg:col-span-7">
              <Card className="h-4 w-full" />
              <Card className="h-4 w-11/12" />
              <Card className="h-4 w-4/5" />
              <Card className="mt-8 h-8 w-1/2" />
              <Card className="h-4 w-full" />
              <Card className="h-4 w-10/12" />
              <Card className="h-4 w-9/12" />
              <Card className="mt-8 h-12 w-44" />
            </div>
          </div>
        ) : variant === "fixtures" ? (
          <div className="mt-9 space-y-4">
            <Card className="h-44 w-full" />
            {[0, 1, 2, 3].map((item) => (
              <Card key={item} className="h-24 w-full" />
            ))}
          </div>
        ) : (
          <div
            className={cn(
              "mt-9 grid gap-4 sm:gap-6",
              variant === "shop" && "grid-cols-2 lg:grid-cols-3",
              variant === "squad" && "grid-cols-2 md:grid-cols-3 xl:grid-cols-4",
              variant === "list" && "sm:grid-cols-2 lg:grid-cols-3",
            )}
          >
            {Array.from({ length: variant === "squad" ? 8 : 6 }).map((_, index) => (
              <div key={index}>
                <Card
                  className={cn(
                    "w-full",
                    variant === "shop" || variant === "list" ? "aspect-[4/5]" : "aspect-[4/5]",
                  )}
                />
                <Card className="mt-4 h-5 w-3/4" />
                <Card className="mt-2 h-4 w-1/2" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
