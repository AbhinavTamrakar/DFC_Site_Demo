import type { Order } from "@/lib/types";

/**
 * Tiny localStorage adapter used only by the mock order service.
 * It keeps demo orders across refreshes. It is not a database and is replaced
 * entirely by the REST implementation when NEXT_PUBLIC_USE_MOCK=false.
 */

const STORAGE_KEY = "dfc_mock_orders_v1";
const MAX_STORED_ORDERS = 20;

export interface StoredMockOrder {
  order: Order;
  token: string;
}

function hasStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function isStoredOrder(value: unknown): value is StoredMockOrder {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<StoredMockOrder>;
  return (
    typeof entry.token === "string" &&
    !!entry.order &&
    typeof entry.order.orderNumber === "string" &&
    typeof entry.order.customer?.phone === "string"
  );
}

export function readMockOrders(): StoredMockOrder[] {
  if (!hasStorage()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isStoredOrder);
  } catch {
    return [];
  }
}

export function saveMockOrder(entry: StoredMockOrder): void {
  if (!hasStorage()) return;
  try {
    const next = [
      entry,
      ...readMockOrders().filter((item) => item.order.orderNumber !== entry.order.orderNumber),
    ].slice(0, MAX_STORED_ORDERS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage may be full or blocked (private mode). Tracking by phone will not
    // survive a refresh in that case, but checkout itself still succeeds.
  }
}

export function findMockOrder(orderNumber: string): StoredMockOrder | undefined {
  const normalized = orderNumber.trim().toUpperCase();
  return readMockOrders().find((item) => item.order.orderNumber.toUpperCase() === normalized);
}
