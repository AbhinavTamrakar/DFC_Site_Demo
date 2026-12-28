import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/format";

interface EmptyStateProps {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
  tone?: "light" | "dark";
  className?: string;
}

/** Shared empty state so every listing can explain what is missing and what to do next. */
export function EmptyState({
  eyebrow = "Nothing here yet",
  title,
  description,
  action,
  icon,
  tone = "light",
  className,
}: EmptyStateProps) {
  const isDark = tone === "dark";
  return (
    <div
      data-reveal
      className={cn(
        "relative overflow-hidden border-2 border-dashed px-5 py-10 text-center sm:px-10 sm:py-14",
        isDark ? "border-white/25 bg-white/[0.04] text-white" : "border-navy/20 bg-white text-navy",
        className,
      )}
    >
      <div className="mx-auto flex max-w-xl flex-col items-center">
        <span
          className={cn(
            "flex h-14 w-14 items-center justify-center",
            isDark ? "bg-yellow text-navy" : "bg-navy text-yellow",
          )}
          aria-hidden="true"
        >
          {icon ?? <Sparkles className="h-6 w-6" />}
        </span>
        <p className={cn("eyebrow mt-5", isDark ? "text-yellow" : "text-royal")}>{eyebrow}</p>
        <h2 className="display mt-3 text-3xl sm:text-4xl">{title}</h2>
        <p className={cn("mt-3 text-[0.98rem] leading-relaxed", isDark ? "text-white/70" : "text-navy/70")}>
          {description}
        </p>
        {action ? <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div> : null}
      </div>
    </div>
  );
}
