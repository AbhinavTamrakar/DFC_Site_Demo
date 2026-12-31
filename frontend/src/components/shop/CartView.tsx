"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Info,
  LoaderCircle,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Trash2,
  TriangleAlert,
  Truck,
} from "lucide-react";
import { BrushStripes } from "@/components/BrushStripes";
import { EmptyState } from "@/components/EmptyState";
import { ErrorNotice } from "@/components/ErrorNotice";
import { MAX_LINE_QUANTITY, useCart } from "@/lib/cart/cart-context";
import { cn, formatNpr } from "@/lib/format";
import { api, USE_MOCK } from "@/lib/services";
import { getErrorMessage } from "@/lib/services/errors";
import type { CartItem, CartItemInput, CartQuote, CartQuoteLine } from "@/lib/types";

function toInputs(items: CartItem[]): CartItemInput[] {
  return items.map((item) => ({
    productId: item.productId,
    size: item.size,
    quantity: item.quantity,
  }));
}

function snapshotLines(items: CartItem[]): CartQuoteLine[] {
  return items.map((item) => ({
    productId: item.productId,
    slug: item.slug,
    name: item.name,
    imageUrl: item.imageUrl,
    size: item.size,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    lineTotal: item.unitPrice * item.quantity,
    availableStock: MAX_LINE_QUANTITY,
    inStock: true,
  }));
}

interface QuoteResult {
  key: string;
  quote: CartQuote | null;
  error: string | null;
}

export function CartView() {
  const { items, hydrated, setQuantity, removeItem, clearCart } = useCart();
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState<QuoteResult | null>(null);

  const inputs = useMemo(() => toInputs(items), [items]);
  const inputKey = useMemo(
    () => `${JSON.stringify(inputs)}::${reloadKey}`,
    [inputs, reloadKey],
  );
  const hasItems = items.length > 0;

  // Quotes are loaded asynchronously. "Loading" and "refreshing" are derived by
  // comparing the latest response key with the current bag, so no state is
  // written synchronously inside the effect.
  useEffect(() => {
    if (!hydrated || inputs.length === 0) return;

    let cancelled = false;
    api.shop
      .quoteCart({ items: inputs, deliveryZone: null })
      .then((nextQuote) => {
        if (cancelled) return;
        setResult({ key: inputKey, quote: nextQuote, error: null });
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setResult({ key: inputKey, quote: null, error: getErrorMessage(cause) });
      });

    return () => {
      cancelled = true;
    };
  }, [hydrated, inputs, inputKey]);

  const settled = result !== null && result.key === inputKey;
  // Only trust a quote that matches the current bag. While a fresh quote is in
  // flight, fall back to local line snapshots (clearly marked "Updating…") so
  // stale server lines or totals are never shown for a changed bag.
  const quote = hasItems && settled ? (result?.quote ?? null) : null;
  const error = hasItems && settled ? (result?.error ?? null) : null;
  const loading = hydrated && hasItems && result === null;
  const refreshing = hydrated && hasItems && result !== null && !settled;

  const lines = useMemo(
    () => (quote ? quote.lines : snapshotLines(items)),
    [quote, items],
  );

  const hasIssues = !!quote && quote.issues.length > 0;
  const subtotal = quote
    ? quote.subtotal
    : lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const itemCount = quote ? quote.itemCount : lines.reduce((sum, line) => sum + line.quantity, 0);
  const canCheckout =
    hydrated && !loading && !refreshing && !error && !hasIssues && !!quote && quote.itemCount > 0;

  const handleClear = () => {
    if (typeof window !== "undefined" && !window.confirm("Remove all items from your bag?")) {
      return;
    }
    clearCart();
  };

  /* ----------------------------- Loading ----------------------------- */
  if (!hydrated || (loading && items.length > 0)) {
    return (
      <div role="status" aria-live="polite" className="shell py-12 sm:py-16" aria-busy="true">
        <span className="sr-only">Loading your bag…</span>
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {[0, 1, 2].map((index) => (
              <div key={index} className="flex animate-pulse gap-4 border-2 border-navy/10 p-4">
                <div className="h-28 w-24 shrink-0 bg-navy/[0.07]" />
                <div className="flex-1 space-y-3 py-1">
                  <div className="h-5 w-2/3 bg-navy/[0.07]" />
                  <div className="h-4 w-1/3 bg-navy/[0.07]" />
                  <div className="h-10 w-32 bg-navy/[0.07]" />
                </div>
              </div>
            ))}
          </div>
          <div className="h-72 animate-pulse border-2 border-navy/10 bg-navy/[0.05] lg:col-span-4" />
        </div>
      </div>
    );
  }

  /* ------------------------------ Empty ------------------------------ */
  if (items.length === 0) {
    return (
      <div className="shell py-12 sm:py-16 lg:py-20">
        <EmptyState
          eyebrow="Your bag · 0 items"
          title="Your bag is empty"
          description="Nothing in the bag yet. Browse the yellow-and-blue collection — home jersey, training tee, scarf, cap and mug."
          icon={<ShoppingBag className="h-6 w-6" />}
          action={
            <>
              <Link href="/shop" className="btn btn-navy">
                Shop the collection
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/squad" className="btn btn-outline-dark">
                Meet the squad
              </Link>
            </>
          }
        />
        <div className="mx-auto mt-8 max-w-xl border-2 border-navy/10 bg-white p-5 text-center text-sm leading-relaxed text-navy/60">
          <p>
            {USE_MOCK ? (
              <>
                <strong className="font-semibold text-navy">Demo store.</strong> Prices, stock,
                delivery fees and payment status are confirmed by the store service. Online
                payments are demo only and we never ask for a PIN or OTP.
              </>
            ) : (
              <>
                <strong className="font-semibold text-navy">Secure store.</strong> Prices, stock
                and delivery fees are confirmed by the store service. Online payments are verified
                before an order is confirmed, and we never ask for a PIN or OTP.
              </>
            )}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="shell py-10 sm:py-14 lg:py-16">
      <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 self-start font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-royal transition-colors hover:text-navy"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Continue shopping
        </Link>
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-1.5 self-start font-condensed text-sm font-semibold uppercase tracking-[0.12em] text-navy/50 transition-colors hover:text-royal"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Clear bag
        </button>
      </div>

      {error ? (
        <ErrorNotice
          title="Could not refresh your bag"
          message={`${error} Your items are still saved on this device.`}
          className="mb-6"
          action={
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="btn btn-navy min-h-10 px-4 text-sm"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
          }
        />
      ) : null}

      {hasIssues && quote ? (
        <div role="alert" className="mb-6 border-2 border-royal bg-white p-4 sm:p-5">
          <p className="flex items-center gap-2 font-condensed text-base font-extrabold uppercase tracking-[0.12em] text-royal">
            <TriangleAlert className="h-4 w-4" aria-hidden="true" />
            Some items need attention
          </p>
          <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-navy/75">
            {quote.issues.map((issue, index) => (
              <li key={`${issue.productId}-${issue.code}-${index}`} className="flex gap-2">
                <span aria-hidden="true" className="text-royal">
                  •
                </span>
                {issue.message}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-navy/55">
            Update the quantity or remove the item to continue to checkout.
          </p>
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* Lines */}
        <section data-reveal aria-labelledby="bag-heading" className="lg:col-span-8">
          <div className="flex items-center justify-between gap-3">
            <h2 id="bag-heading" className="display text-2xl text-navy sm:text-3xl">
              {itemCount} {itemCount === 1 ? "item" : "items"} in your bag
            </h2>
            {refreshing ? (
              <span className="inline-flex items-center gap-1.5 font-condensed text-xs font-semibold uppercase tracking-[0.13em] text-navy/50">
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Updating prices…
              </span>
            ) : (
              <span className="font-condensed text-xs font-semibold uppercase tracking-[0.13em] text-navy/45">
                Prices from the store service
              </span>
            )}
          </div>

          <ul className="mt-4 space-y-4" aria-live="polite">
            {lines.map((line) => (
              <CartLineRow
                key={`${line.productId}::${line.size}`}
                line={line}
                disabled={refreshing}
                onChangeQuantity={(next) => setQuantity(line.productId, line.size, next)}
                onRemove={() => removeItem(line.productId, line.size)}
              />
            ))}
          </ul>

          <div className="mt-6 flex items-start gap-3 border-2 border-navy/10 bg-white p-4 text-sm leading-relaxed text-navy/65">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
            <p>
              Your bag is saved on this device only. Prices and stock shown here are re-checked
              when you continue to checkout; the delivery fee is added once you choose a delivery
              zone.
            </p>
          </div>
        </section>

        {/* Summary */}
        <aside data-reveal data-reveal-delay="1" className="lg:col-span-4" aria-labelledby="summary-heading">
          <div className="relative overflow-hidden border-2 border-navy bg-navy text-white lg:sticky lg:top-24">
            <BrushStripes className="pointer-events-none absolute -bottom-5 -right-1 h-36 w-24 rotate-[8deg] text-yellow/80" />
            <div className="relative">
              <div className="border-b border-white/15 px-5 py-4 sm:px-6">
                <p className="font-condensed text-xs font-bold uppercase tracking-[0.2em] text-yellow">
                  Order summary
                </p>
                <h2 id="summary-heading" className="display mt-1 text-3xl leading-none text-white">
                  The total.
                </h2>
              </div>

              <dl className="space-y-3 px-5 py-5 text-sm sm:px-6">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-white/65">
                    Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})
                  </dt>
                  <dd className="font-condensed text-lg font-bold text-white">
                    {error ? "—" : formatNpr(subtotal)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-white/65">Delivery</dt>
                  <dd className="max-w-[11rem] text-right font-condensed text-sm font-semibold uppercase tracking-[0.08em] text-yellow">
                    Calculated at checkout
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/15 pt-3">
                  <dt className="font-condensed text-base font-bold uppercase tracking-[0.12em] text-white">
                    Total
                  </dt>
                  <dd className="font-condensed text-sm font-semibold text-white/70">
                    Before delivery
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="sr-only">Subtotal total</dt>
                  <dd className="display text-4xl leading-none text-yellow">
                    {error ? "—" : formatNpr(subtotal)}
                  </dd>
                  <dd className="text-xs text-white/50">
                    {refreshing ? "Updating…" : "Excludes delivery"}
                  </dd>
                </div>
              </dl>

              <div className="border-t border-white/15 px-5 py-5 sm:px-6">
                <div className="flex items-start gap-2.5 text-sm leading-relaxed text-white/65">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-yellow" aria-hidden="true" />
                  <p>
                    Free delivery inside Kathmandu Valley. Rs 200 for the rest of Nepal (demo).
                    Choose your zone at checkout.
                  </p>
                </div>

                {canCheckout ? (
                  <Link href="/checkout" className="btn btn-yellow mt-5 w-full">
                    Continue to checkout
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    className="btn btn-yellow mt-5 w-full"
                  >
                    Continue to checkout
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}

                {!canCheckout && !loading && !refreshing ? (
                  <p className="mt-2.5 text-center text-xs leading-relaxed text-yellow/90">
                    {error
                      ? "Checkout is paused until prices are refreshed."
                      : hasIssues
                        ? "Fix the items flagged above to continue."
                        : "Checking your bag…"}
                  </p>
                ) : null}

                <p className="mt-4 text-center text-xs leading-relaxed text-white/45">
                  Guest checkout · No account needed. We never ask for a PIN or OTP.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

interface CartLineRowProps {
  line: CartQuoteLine;
  disabled: boolean;
  onChangeQuantity: (quantity: number) => void;
  onRemove: () => void;
}

function CartLineRow({ line, disabled, onChangeQuantity, onRemove }: CartLineRowProps) {
  const maxQuantity = Math.max(1, Math.min(MAX_LINE_QUANTITY, line.availableStock));
  const unavailable = line.availableStock <= 0 || line.unitPrice <= 0;
  const overStock = line.quantity > line.availableStock;

  return (
    <li
      className={cn(
        "flex gap-3 border-2 bg-white p-3 transition-colors sm:gap-5 sm:p-4",
        line.inStock ? "border-navy/10" : "border-royal",
      )}
    >
      <Link
        href={line.slug ? `/shop/${line.slug}` : "/shop"}
        className="relative block h-28 w-24 shrink-0 overflow-hidden border border-navy/10 bg-white sm:h-36 sm:w-32"
        aria-label={line.slug ? `View ${line.name}` : "View the shop"}
      >
        {line.imageUrl ? (
          <Image
            src={line.imageUrl}
            alt={line.name}
            fill
            sizes="(min-width: 640px) 128px, 96px"
            className="object-contain p-2"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-xs text-navy/40">
            Unavailable
          </span>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="display break-words text-[1.2rem] leading-none text-navy sm:text-[1.45rem]">
              {line.slug ? (
                <Link href={`/shop/${line.slug}`} className="transition-colors hover:text-royal">
                  {line.name}
                </Link>
              ) : (
                line.name
              )}
            </h3>
            <p className="mt-1.5 font-condensed text-xs font-semibold uppercase tracking-[0.13em] text-navy/55">
              Size {line.size} · {formatNpr(line.unitPrice)} each
            </p>
            {!line.inStock || overStock ? (
              <p className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold leading-snug text-royal sm:text-sm">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {unavailable
                  ? "No longer available — remove this item to continue."
                  : `Only ${line.availableStock} in stock. Reduce the quantity to continue.`}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${line.name}, size ${line.size}, from bag`}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center border-2 border-navy/10 text-navy/55 transition-colors hover:border-navy hover:bg-yellow hover:text-navy"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-2 pt-3">
          <div
            className="inline-flex items-stretch border-2 border-navy bg-white"
            role="group"
            aria-label={`Quantity for ${line.name}, size ${line.size}`}
          >
            <button
              type="button"
              onClick={() => onChangeQuantity(line.quantity - 1)}
              disabled={disabled || line.quantity <= 1}
              aria-label={`Decrease quantity of ${line.name}, size ${line.size}`}
              className="inline-flex h-10 w-10 items-center justify-center text-navy transition-colors hover:bg-yellow disabled:cursor-not-allowed disabled:text-navy/25 disabled:hover:bg-transparent"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <output
              aria-live="polite"
              className="flex h-10 w-10 items-center justify-center border-x-2 border-navy font-condensed text-base font-extrabold text-navy"
            >
              {line.quantity}
            </output>
            <button
              type="button"
              onClick={() => onChangeQuantity(line.quantity + 1)}
              disabled={unavailable || disabled || line.quantity >= maxQuantity}
              aria-label={`Increase quantity of ${line.name}, size ${line.size}`}
              className="inline-flex h-10 w-10 items-center justify-center text-navy transition-colors hover:bg-yellow disabled:cursor-not-allowed disabled:text-navy/25 disabled:hover:bg-transparent"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="text-right">
            <p className="font-condensed text-[0.64rem] font-semibold uppercase tracking-[0.13em] text-navy/45">
              Line total
            </p>
            <p className="font-condensed text-xl font-extrabold leading-tight text-navy sm:text-2xl">
              {formatNpr(line.lineTotal)}
            </p>
          </div>
        </div>
      </div>
    </li>
  );
}
