const TRACKING_KEY = "dfc_tracking_tokens_v1";

type TokenMap = Record<string, string>;

function hasSession(): boolean {
  return typeof window !== "undefined" && typeof window.sessionStorage !== "undefined";
}

function readTokens(): TokenMap {
  if (!hasSession()) return {};
  try {
    const raw = window.sessionStorage.getItem(TRACKING_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const result: TokenMap = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === "string") result[key] = value;
    }
    return result;
  } catch {
    return {};
  }
}

/**
 * Remember the short-lived tracking token returned when an order is placed.
 * It is kept in sessionStorage only, so it disappears when the tab closes.
 */
export function saveTrackingToken(orderNumber: string, token: string): void {
  if (!hasSession()) return;
  try {
    const tokens = readTokens();
    tokens[orderNumber.toUpperCase()] = token;
    const entries = Object.entries(tokens).slice(-10);
    window.sessionStorage.setItem(TRACKING_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Session storage can be unavailable in strict privacy modes. The order
    // can still be tracked with the order number and checkout phone number.
  }
}

export function getTrackingToken(orderNumber: string): string | null {
  if (!orderNumber) return null;
  return readTokens()[orderNumber.toUpperCase()] ?? null;
}
