import { API_BASE_URL, IS_MOCK_MODE } from "@/lib/env";

const VISITOR_KEY = "dfc_visitor_id";
let memoryVisitorId: string | null = null;

function createVisitorId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  const random = Math.random().toString(36).slice(2, 14);
  return `visitor-${Date.now().toString(36)}-${random}`;
}

function getVisitorId(): string {
  if (memoryVisitorId) return memoryVisitorId;

  try {
    const stored = window.localStorage.getItem(VISITOR_KEY);
    if (stored && /^[A-Za-z0-9_-]{8,64}$/.test(stored)) {
      memoryVisitorId = stored;
      return stored;
    }

    const id = createVisitorId();
    window.localStorage.setItem(VISITOR_KEY, id);
    memoryVisitorId = id;
    return id;
  } catch {
    memoryVisitorId = createVisitorId();
    return memoryVisitorId;
  }
}

/** Sends an anonymous page-view event to the Laravel analytics endpoint. */
export function trackPageView(path: string): void {
  if (typeof window === "undefined" || IS_MOCK_MODE || !API_BASE_URL) return;
  if (!path.startsWith("/") || path === "/admin" || path.startsWith("/admin/")) return;

  const payload = JSON.stringify({
    type: "page_view",
    path,
    visitorId: getVisitorId(),
    referrer: document.referrer || null,
  });

  void fetch(`${API_BASE_URL}/analytics/events`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: payload,
    keepalive: true,
  }).catch(() => {
    // Analytics must never interfere with the storefront.
  });
}
