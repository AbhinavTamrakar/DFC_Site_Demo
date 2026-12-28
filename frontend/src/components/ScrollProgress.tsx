"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Thin yellow reading-progress bar pinned to the top of the viewport.
 * Purely decorative, updated inside requestAnimationFrame, and driven by the
 * document scroll position so it also resets naturally on client navigation.
 */
export function ScrollProgress() {
  const pathname = usePathname();
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    let frame = 0;

    const paint = () => {
      frame = 0;
      const root = document.documentElement;
      const max = root.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${progress.toFixed(4)})`;
    };

    const requestPaint = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    paint();
    window.addEventListener("scroll", requestPaint, { passive: true });
    window.addEventListener("resize", requestPaint);
    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(requestPaint) : null;
    resizeObserver?.observe(document.documentElement);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", requestPaint);
      window.removeEventListener("resize", requestPaint);
      resizeObserver?.disconnect();
    };
  }, [pathname]);

  return (
    <div aria-hidden="true" className="scroll-progress">
      <span ref={barRef} className="scroll-progress-bar" />
    </div>
  );
}
