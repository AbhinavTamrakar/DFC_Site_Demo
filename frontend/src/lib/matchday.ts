import type { Match, MatchScore } from "@/lib/types";

/**
 * Matchday popup helpers. Everything that decides whether today is matchday is
 * evaluated against Nepal time (Asia/Kathmandu, UTC+05:45), never the device's
 * own timezone. Kept free of React and DOM access at import time so the mock
 * service, the popup and tests can share one implementation.
 */

export const NEPAL_TIME_ZONE = "Asia/Kathmandu";

/** localStorage key: ids of matches whose popup this visitor has already seen. */
export const MATCHDAY_SEEN_STORAGE_KEY = "dfc_matchday_seen_v1";

const MAX_SEEN_MATCHES = 30;
const ELIGIBLE_STATUSES: ReadonlySet<Match["status"]> = new Set([
  "scheduled",
  "live",
  "finished",
]);

/** Routes where the popup must never appear: cart, checkout/payment and order pages. */
const EXCLUDED_PATH_PREFIXES = [
  "/cart",
  "/checkout",
  "/payment",
  "/order",
  "/orders",
  "/track-order",
];

const OFFSET_SUFFIX = /(?:z|[+-]\d{2}:?\d{2})$/i;

/**
 * Parses `Match.kickoffAt`. The contract requires an explicit UTC offset; if a
 * backend omits one, the wall-clock time is treated as Nepal time rather than
 * the visitor's device timezone.
 */
export function parseKickoffAt(value: unknown): Date | null {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw) return null;
  const candidate = OFFSET_SUFFIX.test(raw) ? raw : `${raw}+05:45`;
  const date = new Date(candidate);
  return Number.isNaN(date.getTime()) ? null : date;
}

const nepalDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: NEPAL_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** `YYYY-MM-DD` for the given instant in Nepal time. */
export function nepalDateKey(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  const parts = nepalDateFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  return year && month && day ? `${year}-${month}-${day}` : "";
}

function isMatchStatus(value: unknown): value is Match["status"] {
  return (
    value === "scheduled" ||
    value === "live" ||
    value === "finished" ||
    value === "postponed" ||
    value === "cancelled"
  );
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

/** Validates a score from an untrusted payload. Returns null unless both sides are whole, non-negative numbers. */
export function normalizeScore(score: unknown): MatchScore | null {
  if (!score || typeof score !== "object") return null;
  const candidate = score as Partial<MatchScore>;
  if (!isCount(candidate.dhangadhi) || !isCount(candidate.opponent)) return null;
  return { dhangadhi: candidate.dhangadhi, opponent: candidate.opponent };
}

/** Only absolute http(s) links may be offered as a stream; anything else is ignored. */
export function safeStreamUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

const STATUS_PRIORITY: Record<Match["status"], number> = {
  live: 0,
  scheduled: 1,
  finished: 2,
  postponed: 3,
  cancelled: 3,
};

/**
 * Picks the Dhangadhi FC match to celebrate today (Nepal date). Postponed and
 * cancelled fixtures are never eligible. If more than one match falls on the
 * same Nepal date, a live match wins, then the next scheduled kickoff, then the
 * most recently finished match.
 */
export function selectMatchdayMatch(matches: Match[], now: Date = new Date()): Match | null {
  const today = nepalDateKey(now);
  if (!today || !Array.isArray(matches)) return null;

  const candidates: Array<{ match: Match; kickoff: Date }> = [];
  for (const match of matches) {
    if (!match || typeof match !== "object") continue;
    if (typeof match.id !== "string" || !match.id.trim()) continue;
    if (typeof match.opponent !== "string" || !match.opponent.trim()) continue;
    if (!isMatchStatus(match.status) || !ELIGIBLE_STATUSES.has(match.status)) continue;
    const kickoff = parseKickoffAt(match.kickoffAt);
    if (!kickoff || nepalDateKey(kickoff) !== today) continue;
    candidates.push({ match, kickoff });
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const priority = STATUS_PRIORITY[a.match.status] - STATUS_PRIORITY[b.match.status];
    if (priority !== 0) return priority;
    if (a.match.status === "finished") {
      return b.kickoff.getTime() - a.kickoff.getTime();
    }
    return a.kickoff.getTime() - b.kickoff.getTime();
  });

  return candidates[0].match;
}

const nepalDateLabelFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: NEPAL_TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const nepalTimeFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: NEPAL_TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export interface NepalKickoff {
  /** e.g. "Mon, 28 Dec 2026" in Nepal time */
  date: string;
  /** e.g. "5:30 PM" in Nepal time */
  time: string;
  /** e.g. "5:30 PM NPT" */
  timeWithZone: string;
}

/** Formats a kickoff in Nepal time for display ("5:30 PM NPT"), independent of the device timezone. */
export function formatKickoffInNepal(value: unknown): NepalKickoff | null {
  const date = typeof value === "string" ? parseKickoffAt(value) : value instanceof Date ? value : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  const time = nepalTimeFormatter.format(date).replace(/[\u00a0\u202f]/g, " ");
  return {
    date: nepalDateLabelFormatter.format(date),
    time,
    timeWithZone: `${time} NPT`,
  };
}

/** `?matchday=preview` demo hook. Only honoured when the app is in mock mode. */
export function isMatchdayPreviewQuery(search: string): boolean {
  try {
    return new URLSearchParams(search).get("matchday") === "preview";
  } catch {
    return false;
  }
}

export function isMatchdayExcludedPath(pathname: string): boolean {
  const path = pathname.toLowerCase();
  return EXCLUDED_PATH_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}

/* -------------------------------------------------------------------------- */
/*                         Once-per-match seen storage                        */
/* -------------------------------------------------------------------------- */

/**
 * localStorage can throw (private mode, blocked storage, quota). A module-level
 * mirror keeps the popup dismissible for the current page even then; the popup
 * simply never crashes and never re-appears during that visit.
 */
let memorySeen: string[] = [];

function readSeen(): string[] {
  let stored: string[] = [];
  try {
    const raw = window.localStorage.getItem(MATCHDAY_SEEN_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        stored = parsed.filter((item): item is string => typeof item === "string");
      }
    }
  } catch {
    // Storage unavailable or unreadable: rely on the in-memory list.
  }
  return Array.from(new Set([...stored, ...memorySeen]));
}

export function hasSeenMatch(matchId: string): boolean {
  return readSeen().includes(matchId);
}

export function markMatchSeen(matchId: string): void {
  const next = Array.from(new Set([...readSeen(), matchId])).slice(-MAX_SEEN_MATCHES);
  memorySeen = next;
  try {
    window.localStorage.setItem(MATCHDAY_SEEN_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable or full: memorySeen still prevents repeats this visit.
  }
}
