"use client";

import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { CartItem, Product, Size } from "@/lib/types";

const CART_KEY = "dfc_cart_v1";
export const MAX_LINE_QUANTITY = 10;
const MAX_CART_LINES = 30;
const VALID_SIZES: Size[] = ["S", "M", "L", "XL", "XXL", "One Size"];

interface AddItemInput {
  product: Pick<Product, "id" | "slug" | "name" | "price" | "imageUrl" | "stock">;
  size: Size;
  quantity: number;
}

interface AddItemResult {
  ok: boolean;
  added: number;
  message: string;
}

interface CartSnapshot {
  items: CartItem[];
  hydrated: boolean;
  count: number;
}

interface CartContextValue extends CartSnapshot {
  addItem(input: AddItemInput): AddItemResult;
  setQuantity(productId: string, size: Size, quantity: number): void;
  removeItem(productId: string, size: Size): void;
  clearCart(): void;
}

/* -------------------------------------------------------------------------- */
/*                         Tiny external store (browser)                      */
/* -------------------------------------------------------------------------- */

const SERVER_SNAPSHOT: CartSnapshot = Object.freeze({
  items: [] as CartItem[],
  hydrated: false,
  count: 0,
});

let snapshot: CartSnapshot = SERVER_SNAPSHOT;
let initialized = false;
let storageListenerAttached = false;
const listeners = new Set<() => void>();

function countItems(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<CartItem>;
  return (
    typeof item.productId === "string" &&
    typeof item.slug === "string" &&
    typeof item.name === "string" &&
    typeof item.imageUrl === "string" &&
    typeof item.unitPrice === "number" &&
    typeof item.quantity === "number" &&
    item.quantity >= 1 &&
    VALID_SIZES.includes(item.size as Size)
  );
}

function readCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isCartItem)
      .slice(0, MAX_CART_LINES)
      .map((item) => ({
        ...item,
        quantity: Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.floor(item.quantity))),
      }));
  } catch {
    return [];
  }
}

function persist(items: CartItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota / privacy-mode errors. The in-memory bag still works.
  }
}

function emit(): void {
  for (const listener of listeners) listener();
}

function setItems(next: CartItem[]): void {
  snapshot = { items: next, hydrated: true, count: countItems(next) };
  emit();
}

/**
 * Load the saved bag the first time the store is used on the client.
 * Server rendering and the hydration pass both see the empty snapshot, so
 * markup stays consistent; React re-renders with the stored bag right after.
 */
function ensureLoaded(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  const stored = readCart();
  snapshot = { items: stored, hydrated: true, count: countItems(stored) };
}

function handleStorage(event: StorageEvent): void {
  if (event.key !== null && event.key !== CART_KEY) return;
  const next = readCart();
  snapshot = { items: next, hydrated: true, count: countItems(next) };
  emit();
}

function subscribe(listener: () => void): () => void {
  ensureLoaded();
  listeners.add(listener);
  if (typeof window !== "undefined" && !storageListenerAttached) {
    window.addEventListener("storage", handleStorage);
    storageListenerAttached = true;
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && storageListenerAttached && typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
      storageListenerAttached = false;
      // Reload from storage next time the store is used so changes made in
      // other tabs while nothing was subscribed are not missed.
      initialized = false;
    }
  };
}

function getSnapshot(): CartSnapshot {
  return snapshot;
}

function getServerSnapshot(): CartSnapshot {
  return SERVER_SNAPSHOT;
}

/* -------------------------------------------------------------------------- */
/*                                  Actions                                   */
/* -------------------------------------------------------------------------- */

function lineKey(productId: string, size: Size): string {
  return `${productId}::${size}`;
}

function addItem({ product, size, quantity }: AddItemInput): AddItemResult {
  ensureLoaded();

  const stock = Math.max(0, Math.floor(product.stock));
  if (stock <= 0 || quantity < 1) {
    return { ok: false, added: 0, message: "This item is currently out of stock." };
  }

  const current = snapshot.items;
  const key = lineKey(product.id, size);
  const existing = current.find((item) => lineKey(item.productId, item.size) === key);
  const limit = Math.min(MAX_LINE_QUANTITY, stock);
  const currentQuantity = existing?.quantity ?? 0;
  const nextQuantity = Math.min(limit, currentQuantity + Math.max(1, Math.floor(quantity)));
  const added = nextQuantity - currentQuantity;

  if (added <= 0) {
    return {
      ok: false,
      added: 0,
      message: `You can order up to ${limit} of this item in the demo store.`,
    };
  }

  const next = existing
    ? current.map((item) =>
        lineKey(item.productId, item.size) === key ? { ...item, quantity: nextQuantity } : item,
      )
    : [
        ...current,
        {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          imageUrl: product.imageUrl,
          unitPrice: product.price,
          size,
          quantity: nextQuantity,
        },
      ];

  persist(next);
  setItems(next);

  return {
    ok: true,
    added,
    message: `${product.name} (${size}) added to your bag.`,
  };
}

function setQuantity(productId: string, size: Size, quantity: number): void {
  ensureLoaded();
  const current = snapshot.items;
  const key = lineKey(productId, size);

  if (quantity <= 0) {
    const next = current.filter((item) => lineKey(item.productId, item.size) !== key);
    persist(next);
    setItems(next);
    return;
  }

  const clamped = Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.floor(quantity)));
  const next = current.map((item) =>
    lineKey(item.productId, item.size) === key ? { ...item, quantity: clamped } : item,
  );
  persist(next);
  setItems(next);
}

function removeItem(productId: string, size: Size): void {
  ensureLoaded();
  const key = lineKey(productId, size);
  const next = snapshot.items.filter((item) => lineKey(item.productId, item.size) !== key);
  persist(next);
  setItems(next);
}

function clearCart(): void {
  ensureLoaded();
  persist([]);
  setItems([]);
}

/* -------------------------------------------------------------------------- */
/*                                  Context                                   */
/* -------------------------------------------------------------------------- */

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const value = useMemo<CartContextValue>(
    () => ({ ...state, addItem, setQuantity, removeItem, clearCart }),
    [state],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside a CartProvider.");
  return context;
}
