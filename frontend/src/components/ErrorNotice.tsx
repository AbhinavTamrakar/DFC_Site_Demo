import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/format";

interface ErrorNoticeProps {
  title?: string;
  message: string;
  action?: ReactNode;
  className?: string;
}

/** Yellow-on-navy notice used for inline error, warning and demo callouts. */
export function ErrorNotice({ title = "Something went wrong", message, action, className }: ErrorNoticeProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col gap-3 border-2 border-navy bg-yellow p-4 text-navy sm:flex-row sm:items-start sm:justify-between",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center bg-navy text-yellow" aria-hidden="true">
          <Info className="h-4 w-4" />
        </span>
        <div>
          <p className="font-condensed text-sm font-extrabold uppercase tracking-[0.12em]">{title}</p>
          <p className="mt-1 text-[0.95rem] leading-snug text-navy/85">{message}</p>
        </div>
      </div>
      {action ? <div className="shrink-0 sm:pl-4">{action}</div> : null}
    </div>
  );
}
