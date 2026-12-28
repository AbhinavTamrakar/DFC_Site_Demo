"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const REVEAL_SELECTOR = "[data-reveal]";
/**
 * Reveal state lives in its own data attribute (not a class), and is only
 * written once React has hydrated the element. Next.js hydrates the root
 * layout before the page segment, so touching server-rendered page elements
 * from a layout-level effect would otherwise trip hydration checks.
 */
const STATE_ATTR = "data-reveal-state";
const PENDING = "pending";
const VISIBLE = "visible";
const READY = "ready";
const HYDRATION_GRACE_MS = 1500;

function isHydrated(element: Element): boolean {
  // React attaches internal props/fiber keys to every host node it hydrates.
  // This read-only probe lets us wait for that moment; the timeout fallback
  // below guarantees the effect still runs if React ever changes the keys.
  const keys = Object.keys(element);
  return keys.some(
    (key) => key.startsWith("__reactProps$") || key.startsWith("__reactFiber$"),
  );
}

/**
 * Site-wide scroll reveal driven by IntersectionObserver.
 *
 * Elements opt in with `data-reveal`. Only elements that begin below the
 * viewport are hidden, so above-the-fold content is always visible immediately
 * and nothing stays hidden if JavaScript or IntersectionObserver is unavailable.
 */
export function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const supportsObserver = typeof IntersectionObserver !== "undefined";
    const tracked = new WeakSet<Element>();
    const startedAt = performance.now();
    let observer: IntersectionObserver | null = null;
    let frame = 0;
    let stopped = false;

    const show = (element: Element, animate: boolean) => {
      element.setAttribute(STATE_ATTR, animate ? VISIBLE : READY);
      observer?.unobserve(element);
    };

    if (supportsObserver) {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              show(entry.target, true);
            }
          }
        },
        { rootMargin: "0px", threshold: 0 },
      );
    }

    const register = (element: Element) => {
      if (tracked.has(element)) return;
      tracked.add(element);

      // A persistent element (for example the shared footer) that already
      // played its reveal must not be hidden again after a client navigation.
      if (element.getAttribute(STATE_ATTR) === VISIBLE) return;

      if (!supportsObserver || reducedMotion.matches) {
        show(element, false);
        return;
      }

      const rect = element.getBoundingClientRect();
      // Anything already visible on screen (or above it after back/forward
      // navigation) stays visible immediately. Only content that starts below
      // the fold waits for the reader to scroll to it.
      if (rect.width === 0 || rect.height === 0 || rect.top < window.innerHeight) {
        show(element, false);
        return;
      }

      element.setAttribute(STATE_ATTR, PENDING);
      observer?.observe(element);
    };

    /** Register every hydrated, not-yet-tracked target. Returns true if some are still hydrating. */
    const scan = (force: boolean): boolean => {
      let waiting = false;
      document.querySelectorAll(REVEAL_SELECTOR).forEach((element) => {
        if (tracked.has(element)) return;
        if (force || isHydrated(element)) {
          register(element);
        } else {
          waiting = true;
        }
      });
      return waiting;
    };

    const tick = () => {
      frame = 0;
      if (stopped) return;
      const force = performance.now() - startedAt >= HYDRATION_GRACE_MS;
      const waiting = scan(force);
      if (waiting && !force) {
        frame = requestAnimationFrame(tick);
      }
    };

    const requestScan = () => {
      if (frame || stopped) return;
      frame = requestAnimationFrame(tick);
    };

    const mutationObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node instanceof Element) {
            requestScan();
            return;
          }
        }
      }
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    const onMotionChange = () => {
      if (!reducedMotion.matches) return;
      document
        .querySelectorAll(`${REVEAL_SELECTOR}[${STATE_ATTR}="${PENDING}"]`)
        .forEach((element) => show(element, false));
    };
    reducedMotion.addEventListener("change", onMotionChange);

    requestScan();

    return () => {
      stopped = true;
      if (frame) cancelAnimationFrame(frame);
      mutationObserver.disconnect();
      observer?.disconnect();
      reducedMotion.removeEventListener("change", onMotionChange);
    };
  }, [pathname]);

  return null;
}
