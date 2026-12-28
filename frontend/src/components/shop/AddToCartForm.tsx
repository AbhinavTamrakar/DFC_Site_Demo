"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Minus, Plus, ShoppingBag, TriangleAlert } from "lucide-react";
import { MAX_LINE_QUANTITY, useCart } from "@/lib/cart/cart-context";
import { cn, formatNpr } from "@/lib/format";
import type { Product, Size } from "@/lib/types";

interface AddToCartFormProps {
  product: Product;
}

export function AddToCartForm({ product }: AddToCartFormProps) {
  const { addItem } = useCart();
  const isApparel = product.sizes.length > 1;
  const soldOut = product.stock <= 0;
  const maxQuantity = Math.max(1, Math.min(MAX_LINE_QUANTITY, product.stock));

  const [selectedSize, setSelectedSize] = useState<Size | null>(
    isApparel ? null : (product.sizes[0] ?? null),
  );
  const [quantity, setQuantity] = useState(1);
  const [sizeError, setSizeError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string; addedAt: number } | null>(
    null,
  );

  const lineTotal = useMemo(() => product.price * quantity, [product.price, quantity]);

  const chooseSize = (size: Size) => {
    setSelectedSize(size);
    setSizeError(null);
    setFeedback(null);
  };

  const changeQuantity = (next: number) => {
    setQuantity(Math.min(maxQuantity, Math.max(1, next)));
    setFeedback(null);
  };

  const handleAdd = () => {
    if (soldOut) return;
    if (!selectedSize) {
      setSizeError("Choose a size before adding this item to your bag.");
      return;
    }

    const result = addItem({ product, size: selectedSize, quantity });
    setFeedback({ ok: result.ok, message: result.message, addedAt: Date.now() });
    if (result.ok) setSizeError(null);
  };

  return (
    <div>
      {/* Size */}
      <fieldset>
        <legend className="flex w-full items-center justify-between gap-3">
          <span className="field-label mb-0">Size</span>
          <span className="font-condensed text-[0.78rem] font-semibold uppercase tracking-[0.12em] text-navy/50">
            {isApparel ? "S to XXL · choose one" : "One size"}
          </span>
        </legend>
        <div
          className="mt-2.5 flex flex-wrap gap-2"
          role="group"
          aria-label="Choose a size"
          aria-describedby={sizeError ? "size-error" : undefined}
        >
          {product.sizes.map((size) => {
            const selected = selectedSize === size;
            return (
              <button
                key={size}
                type="button"
                onClick={() => chooseSize(size)}
                aria-pressed={selected}
                disabled={soldOut}
                className={cn(
                  "inline-flex h-12 min-w-[3.25rem] items-center justify-center border-2 px-4 font-condensed text-base font-extrabold uppercase tracking-[0.1em] transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                  selected
                    ? "border-navy bg-navy text-yellow"
                    : "border-navy/20 bg-white text-navy hover:border-navy hover:bg-yellow",
                )}
              >
                {size}
              </button>
            );
          })}
        </div>
        {sizeError ? (
          <p
            id="size-error"
            role="alert"
            className="mt-2.5 flex items-start gap-1.5 text-sm font-medium text-royal"
          >
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {sizeError}
          </p>
        ) : (
          <p className="mt-2.5 text-sm text-navy/55">
            {isApparel
              ? "Apparel runs in S, M, L, XL and XXL. Pick the size you want, then set the quantity."
              : "This item comes in one size."}
          </p>
        )}
      </fieldset>

      {/* Quantity */}
      <div className="mt-6">
        <p className="field-label" id="quantity-label">
          Quantity
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <div
            className="inline-flex items-stretch border-2 border-navy bg-white"
            role="group"
            aria-labelledby="quantity-label"
          >
            <button
              type="button"
              onClick={() => changeQuantity(quantity - 1)}
              disabled={quantity <= 1 || soldOut}
              aria-label="Decrease quantity"
              className="inline-flex h-12 w-12 items-center justify-center text-navy transition-colors hover:bg-yellow disabled:cursor-not-allowed disabled:text-navy/25 disabled:hover:bg-transparent"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <output
              aria-live="polite"
              className="flex h-12 w-12 items-center justify-center border-x-2 border-navy font-condensed text-lg font-extrabold text-navy"
            >
              {quantity}
            </output>
            <button
              type="button"
              onClick={() => changeQuantity(quantity + 1)}
              disabled={quantity >= maxQuantity || soldOut}
              aria-label="Increase quantity"
              className="inline-flex h-12 w-12 items-center justify-center text-navy transition-colors hover:bg-yellow disabled:cursor-not-allowed disabled:text-navy/25 disabled:hover:bg-transparent"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="text-sm leading-snug text-navy/55">
            {soldOut
              ? "This item is currently out of stock."
              : `Maximum ${maxQuantity} per order in the demo store.`}
          </p>
        </div>
      </div>

      {/* Add button */}
      <div className="mt-7">
        <button
          type="button"
          onClick={handleAdd}
          disabled={soldOut}
          className="btn btn-yellow min-h-14 w-full border-navy bg-yellow text-base shadow-[5px_5px_0_0_#07112B] hover:bg-white sm:w-auto sm:min-w-[18rem]"
        >
          <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
          {soldOut ? "Out of stock" : `Add to bag · ${formatNpr(lineTotal)}`}
        </button>
        <p className="mt-3 text-sm leading-relaxed text-navy/55">
          {soldOut
            ? "Check back soon or browse other items in the collection."
            : "Adding to your bag does not place an order. Prices, stock and delivery are confirmed at checkout."}
        </p>
      </div>

      {/* Feedback */}
      {feedback ? (
        <div
          role={feedback.ok ? "status" : "alert"}
          className={cn(
            "mt-5 border-2 p-4",
            feedback.ok ? "border-navy bg-yellow text-navy" : "border-royal bg-white text-royal",
          )}
        >
          <div className="flex items-start gap-3">
            {feedback.ok ? (
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center bg-navy text-yellow"
                aria-hidden="true"
              >
                <Check className="h-4 w-4" />
              </span>
            ) : (
              <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <p className="font-condensed text-base font-extrabold uppercase tracking-[0.1em]">
                {feedback.ok ? "Added to your bag" : "Not added"}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-navy/80">{feedback.message}</p>
              {feedback.ok ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href="/cart" className="btn btn-navy min-h-10 px-4 text-sm">
                    View bag
                  </Link>
                  <Link href="/shop" className="btn btn-outline-dark min-h-10 px-4 text-sm">
                    Keep shopping
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
