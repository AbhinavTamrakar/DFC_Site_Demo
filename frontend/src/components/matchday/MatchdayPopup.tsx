"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, Clock, ExternalLink, Info, MapPin, Play, X } from "lucide-react";
import { IS_MOCK_MODE } from "@/lib/env";
import { cn, getInitials } from "@/lib/format";
import {
  formatKickoffInNepal,
  hasSeenMatch,
  isMatchdayExcludedPath,
  isMatchdayPreviewQuery,
  markMatchSeen,
  normalizeScore,
  safeStreamUrl,
  selectMatchdayMatch,
} from "@/lib/matchday";
import { api } from "@/lib/services";
import type { Match } from "@/lib/types";

interface ActivePopup {
  match: Match;
  /** True only for the mock-mode `?matchday=preview` sample. */
  preview: boolean;
  pathname: string;
}

/**
 * Matchday popup, mounted once from the root layout.
 *
 * - The today-check runs in the browser against the Asia/Kathmandu date, so a
 *   cached page can never show yesterday's match.
 * - Shown at most once per match id per visitor (localStorage, with an
 *   in-memory fallback when storage is unavailable or blocked).
 * - Never shown on cart, checkout/payment or order pages.
 * - `?matchday=preview` shows a clearly labelled sample match in mock mode only.
 */
export function MatchdayPopup() {
  const pathname = usePathname();
  const [popup, setPopup] = useState<ActivePopup | null>(null);
  const [lastPathname, setLastPathname] = useState(pathname);
  const dialogRef = useRef<HTMLDivElement>(null);
  const resolvedRef = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  // A popup belongs to the page it opened on. As soon as the route changes
  // (browser back/forward, a link, anything), drop it so it can never reappear
  // stale on a later navigation during the same visit.
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    if (popup !== null) setPopup(null);
  }

  const isOpen =
    popup !== null && popup.pathname === pathname && !isMatchdayExcludedPath(pathname);

  // Decide whether today is matchday. Runs on the client after mount (never on
  // the server), and on client navigations while the site is still unresolved.
  useEffect(() => {
    if (isMatchdayExcludedPath(pathname)) return;

    const previewRequested = IS_MOCK_MODE && isMatchdayPreviewQuery(window.location.search);
    // Real matchdays are checked once per site visit; preview is always allowed to re-open.
    if (resolvedRef.current && !previewRequested) return;

    let cancelled = false;
    const requestedPath = pathname;

    api.matches
      .getMatches(previewRequested ? { preview: true } : undefined)
      .then((matches) => {
        if (cancelled) return;

        if (previewRequested) {
          const sample = Array.isArray(matches) ? matches[0] : undefined;
          if (sample) setPopup({ match: sample, preview: true, pathname: requestedPath });
          return;
        }

        resolvedRef.current = true;
        const todaysMatch = selectMatchdayMatch(matches, new Date());
        if (!todaysMatch || hasSeenMatch(todaysMatch.id)) return;

        // Mark on display: one showing per match, no matter how it is dismissed.
        markMatchSeen(todaysMatch.id);
        setPopup({ match: todaysMatch, preview: false, pathname: requestedPath });
      })
      .catch(() => {
        // Failure, timeout or malformed response: show nothing.
        if (!cancelled) resolvedRef.current = true;
      });

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  // Dialog behaviour: lock page scroll, move focus in, trap Tab, close on
  // Escape, and return focus to whatever was focused before the popup opened.
  useEffect(() => {
    if (!isOpen) return;

    const dialog = dialogRef.current;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.focus({ preventScroll: true });

    const getFocusable = (): HTMLElement[] => {
      if (!dialog) return [];
      return Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setPopup(null);
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        dialog?.focus({ preventScroll: true });
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || active === dialog || !dialog?.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog?.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [isOpen]);

  if (!isOpen || !popup) return null;

  const { match, preview } = popup;
  const isLive = match.status === "live";
  const isFinished = match.status === "finished";
  const score = isLive || isFinished ? normalizeScore(match.score) : null;
  const watchUrl = isLive ? safeStreamUrl(match.streamUrl) : null;
  const kickoff = formatKickoffInNepal(match.kickoffAt);
  const opponentName =
    typeof match.opponent === "string" && match.opponent.trim()
      ? match.opponent.trim()
      : "Opponent";
  const venue =
    typeof match.venue === "string" && match.venue.trim()
      ? match.venue.trim()
      : "Venue to be announced";
  const isHome = match.isHome === true;

  const statusLabel = isLive ? "LIVE" : isFinished ? "Full time" : "Today";

  const close = () => setPopup(null);

  const description = [
    preview ? "Sample match preview." : null,
    `${isHome ? "Home" : "Away"} match: Dhangadhi FC versus ${opponentName}.`,
    isLive
      ? score
        ? `Live. Dhangadhi FC ${score.dhangadhi}, ${opponentName} ${score.opponent}.`
        : "Live now."
      : isFinished
        ? score
          ? `Full time. Dhangadhi FC ${score.dhangadhi}, ${opponentName} ${score.opponent}.`
          : "Full time."
        : kickoff
          ? `Kickoff ${kickoff.timeWithZone} on ${kickoff.date}.`
          : null,
    `Venue: ${venue}.`,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-center sm:p-6">
      <div
        aria-hidden="true"
        onClick={close}
        className="matchday-backdrop absolute inset-0 bg-navy/80 backdrop-blur-sm"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className="matchday-dialog relative max-h-[calc(100dvh-1.5rem)] w-full max-w-[30rem] overflow-x-hidden overflow-y-auto overscroll-contain border-2 border-yellow bg-navy text-white shadow-[8px_8px_0_0_#FED406] focus:outline-none sm:max-w-lg sm:shadow-[12px_12px_0_0_#FED406]"
      >
        {/* Diagonal stripe detail + yellow spine */}
        <div
          aria-hidden="true"
          className="diag-lines pointer-events-none absolute right-0 top-0 h-full w-20 text-yellow/20 sm:w-28"
        />
        <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-yellow sm:w-2" />

        <div className="relative p-4 pl-5 sm:p-7 sm:pl-8">
          <p id={descriptionId} className="sr-only">
            {description}
          </p>

          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-condensed text-[0.72rem] font-bold uppercase tracking-[0.2em] text-yellow/80">
                {preview ? "Preview" : "Today · Nepal time"}
              </p>
              <h2
                id={titleId}
                className="display mt-2 text-[clamp(2.9rem,13vw,4.5rem)] leading-[0.85] text-yellow"
              >
                Matchday
              </h2>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close matchday popup"
              className="-mr-1 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center border-2 border-white/20 text-white transition-colors hover:border-yellow hover:text-yellow"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Status + clear sample label for the preview */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {isLive ? (
              <span className="inline-flex items-center gap-1.5 bg-yellow px-2.5 py-1 font-condensed text-[0.7rem] font-extrabold uppercase leading-none tracking-[0.16em] text-navy">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 animate-pulse rounded-full bg-navy motion-reduce:animate-none"
                />
                LIVE
              </span>
            ) : (
              <span
                className={cn(
                  "inline-flex items-center px-2.5 py-1 font-condensed text-[0.7rem] font-extrabold uppercase leading-none tracking-[0.16em]",
                  isFinished
                    ? "border border-white/25 text-white"
                    : "border border-yellow/50 text-yellow",
                )}
              >
                {statusLabel}
              </span>
            )}
            {preview ? (
              <span className="inline-flex items-center bg-white px-2.5 py-1 font-condensed text-[0.7rem] font-extrabold uppercase leading-none tracking-[0.16em] text-navy">
                Sample
              </span>
            ) : null}
            {isLive && watchUrl ? (
              <span className="ml-auto inline-flex items-center gap-1 font-condensed text-[0.68rem] font-bold uppercase tracking-[0.16em] text-yellow/80">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-yellow" />
                Stream available
              </span>
            ) : null}
          </div>

          {/* Teams + score */}
          <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2 sm:gap-4">
            <div className="flex min-w-0 flex-col items-center text-center">
              <Image
                src="/images/crest.png"
                alt="Dhangadhi FC crest"
                width={112}
                height={112}
                className="h-16 w-16 rounded-[5px] object-cover ring-1 ring-yellow/60 sm:h-20 sm:w-20"
              />
              <p className="display mt-2.5 text-[1.15rem] leading-[0.95] text-white sm:text-[1.4rem]">
                Dhangadhi FC
              </p>
              <p className="mt-1.5 font-condensed text-[0.68rem] font-bold uppercase tracking-[0.16em] text-yellow">
                {isHome ? "Home" : "Away"}
              </p>
            </div>

            <div className="flex min-h-16 flex-col items-center justify-center self-center pt-1">
              {score ? (
                <>
                  <p
                    className="display flex items-center gap-1 text-[2.05rem] leading-none text-white sm:gap-1.5 sm:text-[2.6rem]"
                    aria-label={`Dhangadhi FC ${score.dhangadhi}, ${opponentName} ${score.opponent}`}
                  >
                    <span aria-hidden="true">{score.dhangadhi}</span>
                    <span aria-hidden="true" className="text-yellow/80">
                      –
                    </span>
                    <span aria-hidden="true">{score.opponent}</span>
                  </p>
                  <p className="mt-1.5 font-condensed text-[0.58rem] font-bold uppercase tracking-[0.14em] text-white/45">
                    Dhangadhi first
                  </p>
                </>
              ) : isLive || isFinished ? (
                <span aria-hidden="true" className="display text-2xl text-white/40">
                  —
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className="display flex h-10 w-10 items-center justify-center border-2 border-white/20 text-sm text-white/60 sm:h-11 sm:w-11 sm:text-base"
                >
                  VS
                </span>
              )}
            </div>

            <div className="flex min-w-0 flex-col items-center text-center">
              <span
                aria-hidden="true"
                className="flex h-16 w-16 items-center justify-center border-2 border-white/15 bg-white/[0.06] font-display text-2xl leading-none text-yellow sm:h-20 sm:w-20 sm:text-3xl"
              >
                {getInitials(opponentName)}
              </span>
              <p className="display mt-2.5 break-words text-[1.15rem] leading-[0.95] text-white sm:text-[1.4rem]">
                {opponentName}
              </p>
              <p className="mt-1.5 font-condensed text-[0.68rem] font-bold uppercase tracking-[0.16em] text-yellow/80">
                {isHome ? "Away" : "Home"}
              </p>
            </div>
          </div>

          {/* Kickoff (Nepal time) + venue */}
          <dl className="mt-5 divide-y divide-white/10 border-y border-white/10 text-sm">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="flex shrink-0 items-center gap-2 font-condensed text-[0.72rem] font-bold uppercase tracking-[0.16em] text-white/50">
                <Clock className="h-4 w-4 text-yellow" aria-hidden="true" />
                Kickoff · Nepal time
              </dt>
              <dd className="text-right font-condensed text-base font-bold uppercase leading-tight tracking-wide text-white sm:text-lg">
                {kickoff ? kickoff.timeWithZone : "To be confirmed"}
                {kickoff ? (
                  <span className="block font-sans text-xs font-normal normal-case tracking-normal text-white/55">
                    {kickoff.date}
                  </span>
                ) : null}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="flex shrink-0 items-center gap-2 font-condensed text-[0.72rem] font-bold uppercase tracking-[0.16em] text-white/50">
                <MapPin className="h-4 w-4 text-yellow" aria-hidden="true" />
                Venue
              </dt>
              <dd className="text-right font-condensed text-base font-bold uppercase leading-tight tracking-wide text-white sm:text-lg">
                {venue}
              </dd>
            </div>
          </dl>

          {/* Actions */}
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {watchUrl ? (
              <a
                href={watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={close}
                className="btn btn-yellow min-h-12 px-4 sm:col-span-2"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Watch
                <span className="sr-only">(opens in a new tab)</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : null}
            <Link
              href="/fixtures"
              onClick={close}
              className={cn("btn min-h-12 px-4", watchUrl ? "btn-outline-light" : "btn-yellow")}
            >
              View match
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/shop" onClick={close} className="btn btn-outline-light min-h-12 px-4">
              Shop the jersey
            </Link>
          </div>

          {preview ? (
            <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-white/60">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-yellow" aria-hidden="true" />
              Sample match shown only with the preview link. It is not a real fixture.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
