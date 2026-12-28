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
const STAGGER_ATTR = "data-reveal-stagger";
const DELAY_ATTR = "data-reveal-delay";
const PENDING = "pending";
const VISIBLE = "visible";
const READY = "ready";
const HYDRATION_GRACE_MS = 1500;
const MAX_AUTO_STAGGER = 5;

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
 * Position among reveal-able siblings. Connected grids/cards then cascade in
 * one after another instead of all firing on the same frame.
 */
function getSiblingStagger(element: Element): number {
  let index = 0;
  let sibling = element.previousElementSibling;
  while (sibling && index < MAX_AUTO_STAGGER) {
    if (sibling.hasAttribute("data-reveal")) index += 1;
    sibling = sibling.previousElementSibling;
  }
  return index;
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
    const pendingElements = new Set<Element>();
    const startedAt = performance.now();
    let observer: IntersectionObserver | null = null;
    let frame = 0;
    let stopped = false;

    const show = (element: Element, animate: boolean) => {
      pendingElements.delete(element);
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
        { rootMargin: "0px", threshold: 0.05 },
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

      if (!element.hasAttribute(DELAY_ATTR)) {
        const stagger = getSiblingStagger(element);
        if (stagger > 0) {
          element.setAttribute(STAGGER_ATTR, String(stagger));
        }
      }

      pendingElements.add(element);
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
      if (!reducedMotion.matches || pendingElements.size === 0) return;
      [...pendingElements].forEach((element) => show(element, false));
    };
    reducedMotion.addEventListener("change", onMotionChange);
    // Some embedded browsers update matchMedia matches without emitting the
    // change event; a light fallback check keeps reduced-motion respected.
    const motionWatch = window.setInterval(onMotionChange, 300);

    requestScan();

    return () => {
      stopped = true;
      if (frame) cancelAnimationFrame(frame);
      window.clearInterval(motionWatch);
      mutationObserver.disconnect();
      observer?.disconnect();
      reducedMotion.removeEventListener("change", onMotionChange);
    };
  }, [pathname]);

  return null;
}
