"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CircleCheck,
  CircleDot,
  Clock,
  CreditCard,
  Info,
  LoaderCircle,
  MapPin,
  Package,
  PackageCheck,
  PackageSearch,
  ReceiptText,
  RotateCcw,
  Search,
  Truck,
  X,
} from "lucide-react";
import { BrushStripes } from "@/components/BrushStripes";
import { ErrorNotice } from "@/components/ErrorNotice";
import { getTrackingToken } from "@/lib/cart/storage";
import {
  cn,
  formatDateTime,
  formatNpr,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/format";
import { api, USE_MOCK } from "@/lib/services";
import { getErrorMessage } from "@/lib/services/errors";
import type { Order, OrderStatus } from "@/lib/types";

const DEMO_ORDER_NUMBER = "DFC-DEMO-0001";
const DEMO_ORDER_PHONE = "9800000000";

const PIPELINE: Array<{ status: OrderStatus; label: string; hint: string }> = [
  { status: "placed", label: "Placed", hint: "Order received" },
  { status: "confirmed", label: "Confirmed", hint: "Accepted by the store" },
  { status: "processing", label: "Processing", hint: "Being prepared" },
  { status: "shipped", label: "Shipped", hint: "On the way" },
  { status: "delivered", label: "Delivered", hint: "Handed over" },
];

const ZONE_LABELS = {
  inside_valley: "Inside Kathmandu Valley",
  outside_valley: "Rest of Nepal",
} as const;

function statusIndex(status: OrderStatus): number {
  switch (status) {
    case "placed":
    case "pending":
      return 0;
    case "confirmed":
      return 1;
    case "processing":
    case "packed":
      return 2;
    case "shipped":
      return 3;
    case "delivered":
      return 4;
    default:
      return -1;
  }
}

interface TrackOrderViewProps {
  initialOrder?: string;
  justPlaced?: boolean;
}

export function TrackOrderView({ initialOrder = "", justPlaced = false }: TrackOrderViewProps) {
  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [manualLoading, setManualLoading] = useState(false);
  const [autoSettled, setAutoSettled] = useState(() => initialOrder === "");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ orderNumber?: string; phone?: string }>({});
  const resultRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);

  const loading = manualLoading || !autoSettled;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const track = useCallback(
    async (input: { orderNumber: string; phone?: string; token?: string }) => {
      setManualLoading(true);
      setError(null);
      setFieldErrors({});
      try {
        const result = await api.orders.trackOrder(input);
        if (!mountedRef.current) return;
        setOrder(result);
        setOrderNumber(result.orderNumber);
        requestAnimationFrame(() => {
          resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      } catch (cause: unknown) {
        if (!mountedRef.current) return;
        setOrder(null);
        setError(getErrorMessage(cause));
      } finally {
        if (mountedRef.current) setManualLoading(false);
      }
    },
    [],
  );

  // Auto-track an order that was just placed, using the short-lived session token.
  // All state updates happen in async callbacks so nothing is set synchronously
  // while the effect is running.
  useEffect(() => {
    if (!initialOrder) return;
    let cancelled = false;
    const token = getTrackingToken(initialOrder);
    if (!token) {
      Promise.resolve().then(() => {
        if (!cancelled) setAutoSettled(true);
      });
      return () => {
        cancelled = true;
      };
    }

    api.orders
      .trackOrder({ orderNumber: initialOrder, token })
      .then((result) => {
        if (cancelled) return;
        setOrder(result);
        setOrderNumber(result.orderNumber);
        requestAnimationFrame(() => {
          resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setOrder(null);
        setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (!cancelled) setAutoSettled(true);
      });

    return () => {
      cancelled = true;
    };
  }, [initialOrder]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: { orderNumber?: string; phone?: string } = {};
    const cleanOrder = orderNumber.trim();
    const digits = phone.replace(/\D/g, "");

    if (!cleanOrder) nextErrors.orderNumber = "Enter your order number, for example DFC-2026-1234.";
    if (!digits) {
      nextErrors.phone = "Enter the mobile number used when the order was placed.";
    } else if (digits.length < 7) {
      nextErrors.phone = "Enter the full mobile number used when the order was placed.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    void track({ orderNumber: cleanOrder, phone: digits });
  };

  const useDemoOrder = () => {
    setOrderNumber(DEMO_ORDER_NUMBER);
    setPhone(DEMO_ORDER_PHONE);
    void track({ orderNumber: DEMO_ORDER_NUMBER, phone: DEMO_ORDER_PHONE });
  };

  const resetTracking = () => {
    setOrder(null);
    setError(null);
    setFieldErrors({});
    setPhone("");
    setOrderNumber("");
  };

  return (
    <div className="shell py-10 sm:py-14 lg:py-16">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* ----------------------------- Form ----------------------------- */}
        <section data-reveal aria-labelledby="track-form-heading" className="lg:col-span-5">
          <div className="border-2 border-navy/10 bg-white p-5 sm:p-6 lg:p-7">
            <p className="eyebrow text-royal">
              <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
              Order tracking
            </p>
            <h2 id="track-form-heading" className="display mt-3 text-[clamp(2rem,4.6vw,2.9rem)] text-navy">
              Find your <span className="serif-accent font-normal text-royal">order.</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-navy/65 sm:text-[0.98rem]">
              Enter your order number and the mobile number you used at checkout. Orders placed
              in this browser tab can also be opened automatically.
            </p>

            {justPlaced && initialOrder ? (
              <div
                role="status"
                className="mt-5 flex items-start gap-3 border-2 border-navy bg-yellow p-4 text-navy"
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center bg-navy text-yellow"
                  aria-hidden="true"
                >
                  <Check className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-condensed text-sm font-extrabold uppercase tracking-[0.12em]">
                    Order placed
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-navy/80">
                    {order
                      ? order.paymentIsDemo
                        ? `Order ${order.orderNumber} was recorded by the demo store.`
                        : `Order ${order.orderNumber} was received.`
                      : `Order ${initialOrder} was placed. Enter your phone number below if it does not load automatically.`}
                  </p>
                </div>
              </div>
            ) : null}

            {USE_MOCK ? (
              <div className="mt-5 border-2 border-dashed border-navy/25 bg-white p-4">
                <p className="flex items-center gap-2 font-condensed text-sm font-extrabold uppercase tracking-[0.12em] text-navy">
                  <PackageSearch className="h-4 w-4 text-royal" aria-hidden="true" />
                  Just testing? Use the demo order
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-navy/65">
                  Order <strong className="font-semibold text-navy">{DEMO_ORDER_NUMBER}</strong>{" "}
                  with phone <strong className="font-semibold text-navy">{DEMO_ORDER_PHONE}</strong>{" "}
                  is a ready-made demo order. This shortcut only appears in mock mode.
                </p>
                <button
                  type="button"
                  onClick={useDemoOrder}
                  disabled={loading}
                  className="btn btn-outline-dark mt-3 min-h-10 px-4 text-sm"
                >
                  Track demo order
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}

            <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label htmlFor="track-order-number" className="field-label">
                  Order number
                </label>
                <input
                  id="track-order-number"
                  name="orderNumber"
                  type="text"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  className="field font-condensed uppercase tracking-[0.06em]"
                  placeholder="DFC-2026-1234"
                  value={orderNumber}
                  onChange={(event) => {
                    setOrderNumber(event.target.value);
                    setFieldErrors((current) => ({ ...current, orderNumber: undefined }));
                  }}
                  aria-invalid={fieldErrors.orderNumber ? "true" : undefined}
                  aria-describedby={fieldErrors.orderNumber ? "track-order-number-error" : "track-order-number-hint"}
                  disabled={loading}
                />
                {fieldErrors.orderNumber ? (
                  <p
                    id="track-order-number-error"
                    role="alert"
                    className="mt-2 text-sm font-medium text-royal"
                  >
                    {fieldErrors.orderNumber}
                  </p>
                ) : (
                  <p id="track-order-number-hint" className="mt-1.5 text-xs text-navy/50">
                    You will find it on your order confirmation, for example DFC-2026-4821.
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="track-phone" className="field-label">
                  Mobile number used at checkout
                </label>
                <input
                  id="track-phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  className="field"
                  placeholder="98XXXXXXXX"
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    setFieldErrors((current) => ({ ...current, phone: undefined }));
                  }}
                  aria-invalid={fieldErrors.phone ? "true" : undefined}
                  aria-describedby={fieldErrors.phone ? "track-phone-error" : undefined}
                  disabled={loading}
                />
                {fieldErrors.phone ? (
                  <p id="track-phone-error" role="alert" className="mt-2 text-sm font-medium text-royal">
                    {fieldErrors.phone}
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-yellow w-full border-navy shadow-[4px_4px_0_0_#07112B] hover:bg-white"
              >
                {loading ? (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Checking order…
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Track order
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 flex items-start gap-2.5 border-t-2 border-navy/10 pt-5 text-sm leading-relaxed text-navy/60">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
              <p>
                {USE_MOCK
                  ? "This is a demo store, so tracking shows demo orders only. "
                  : "Use the order number and mobile number from your checkout confirmation. "}
                Need help? Read{" "}
                <Link href="/delivery-returns" className="font-semibold text-royal underline decoration-2 underline-offset-2 hover:text-navy">
                  Delivery &amp; Returns
                </Link>{" "}
                or{" "}
                <Link href="/contact" className="font-semibold text-royal underline decoration-2 underline-offset-2 hover:text-navy">
                  contact the club
                </Link>
                .
              </p>
            </div>
          </div>
        </section>

        {/* ---------------------------- Result ---------------------------- */}
        <section aria-labelledby="track-result-heading" className="lg:col-span-7" ref={resultRef}>
          {loading ? (
            <div role="status" aria-live="polite" aria-busy="true" className="border-2 border-navy/10 bg-white p-5 sm:p-6 lg:p-7">
              <span className="sr-only">Loading order details…</span>
              <div className="h-4 w-28 animate-pulse bg-navy/10" />
              <div className="mt-4 h-10 w-2/3 animate-pulse bg-navy/10" />
              <div className="mt-7 grid grid-cols-5 gap-2">
                {[0, 1, 2, 3, 4].map((index) => (
                  <div key={index} className="h-16 animate-pulse bg-navy/[0.07]" />
                ))}
              </div>
              <div className="mt-7 space-y-3">
                <div className="h-16 animate-pulse bg-navy/[0.07]" />
                <div className="h-16 animate-pulse bg-navy/[0.07]" />
              </div>
            </div>
          ) : error ? (
            <div className="space-y-4">
              <ErrorNotice
                title="We could not find that order"
                message={error}
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setFieldErrors({});
                    }}
                    className="btn btn-navy min-h-10 px-4 text-sm"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Try again
                  </button>
                }
              />
              <div className="border-2 border-navy/10 bg-white p-5 text-sm leading-relaxed text-navy/65 sm:p-6">
                <p className="font-condensed text-sm font-extrabold uppercase tracking-[0.12em] text-navy">
                  Things to check
                </p>
                <ul className="mt-2.5 space-y-1.5">
                  <li className="flex gap-2">
                    <span aria-hidden="true" className="text-royal">
                      •
                    </span>
                    The order number matches your confirmation (it starts with DFC-).
                  </li>
                  <li className="flex gap-2">
                    <span aria-hidden="true" className="text-royal">
                      •
                    </span>
                    The phone number is the same one you entered at checkout.
                  </li>
                  {USE_MOCK ? (
                    <li className="flex gap-2">
                      <span aria-hidden="true" className="text-royal">
                        •
                      </span>
                      In this demo, orders are kept only in the browser where they were placed.
                    </li>
                  ) : null}
                </ul>
              </div>
            </div>
          ) : order ? (
            <OrderResult
              order={order}
              highlightPlaced={justPlaced}
              onReset={resetTracking}
              autoNote={
                !justPlaced && !phone && initialOrder
                  ? "Loaded automatically using the tracking token saved in this tab."
                  : undefined
              }
            />
          ) : (
            <div className="relative overflow-hidden border-2 border-dashed border-navy/20 bg-white px-5 py-10 text-center sm:px-8 sm:py-14">
              <BrushStripes className="pointer-events-none absolute -bottom-6 right-5 h-32 w-20 rotate-[8deg] text-royal/15" />
              <span
                className="mx-auto flex h-14 w-14 items-center justify-center bg-navy text-yellow"
                aria-hidden="true"
              >
                <PackageSearch className="h-6 w-6" />
              </span>
              <p className="eyebrow mt-5 text-royal">Order tracking</p>
              <h2 id="track-result-heading" className="display mt-3 text-3xl text-navy sm:text-4xl">
                Where is my order?
              </h2>
              <p className="mx-auto mt-3 max-w-md text-[0.98rem] leading-relaxed text-navy/65">
                Enter your order number and phone number to see its current stage, items and
                delivery details.
              </p>
              <ol className="mx-auto mt-7 grid max-w-lg grid-cols-5 gap-1.5 text-center sm:gap-2">
                {PIPELINE.map((step, index) => (
                  <li key={step.status} className="flex flex-col items-center gap-1.5">
                    <span
                      className={cn(
                        "flex h-9 w-9 items-center justify-center border-2 border-navy font-condensed text-sm font-extrabold",
                        index === 0 ? "bg-yellow text-navy" : "bg-white text-navy/50",
                      )}
                      aria-hidden="true"
                    >
                      {index + 1}
                    </span>
                    <span className="font-condensed text-[0.66rem] font-bold uppercase tracking-[0.1em] text-navy/60 sm:text-[0.72rem]">
                      {step.label}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-7 text-xs leading-relaxed text-navy/45">
                Placed → Confirmed → Processing → Shipped → Delivered
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function OrderResult({
  order,
  highlightPlaced,
  onReset,
  autoNote,
}: {
  order: Order;
  highlightPlaced: boolean;
  onReset: () => void;
  autoNote?: string;
}) {
  const cancelled = order.status === "cancelled";
  const currentIndex = statusIndex(order.status);
  const isOnline = order.paymentMethod !== "cod";
  const methodLabel = PAYMENT_METHOD_LABELS[order.paymentMethod];
  const paymentPending = order.paymentStatus === "pending" && !cancelled;
  const paidLabel =
    order.paymentStatus === "paid" && order.paymentIsDemo
      ? "Paid (demo)"
      : PAYMENT_STATUS_LABELS[order.paymentStatus];

  let cancelledTitle = "This order was cancelled";
  let cancelledMessage = USE_MOCK
    ? "This demo order is marked as cancelled. If you have questions, check the timeline below or contact the club."
    : "This order is marked as cancelled. If you have questions, check the timeline below or contact the club.";

  if (order.paymentStatus === "failed") {
    cancelledTitle = "Payment failed — order cancelled";
    cancelledMessage = `The ${methodLabel} payment did not complete, so the order was cancelled. Any reserved stock has been released. You can try again from the shop.`;
  } else if (order.paymentStatus === "cancelled") {
    cancelledTitle = "Payment cancelled — order cancelled";
    cancelledMessage = `The ${methodLabel} payment was cancelled, so the order was cancelled. Any reserved stock has been released. You can try again from the shop.`;
  } else if (order.paymentStatus === "expired") {
    cancelledTitle = "Payment expired — order cancelled";
    cancelledMessage = `The ${methodLabel} payment window expired before payment was completed, so the order was cancelled and any reserved stock was released.`;
  } else if (order.paymentStatus === "paid" && isOnline) {
    cancelledTitle = "Order cancelled after payment";
    cancelledMessage = `${methodLabel} reported a successful payment after this order was cancelled. The store team will contact you about a refund.`;
  }

  return (
    <div className="space-y-5" aria-live="polite">
      {/* Header card */}
      <div className="relative overflow-hidden border-2 border-navy bg-navy text-white">
        <BrushStripes className="pointer-events-none absolute -bottom-5 -right-1 h-32 w-20 rotate-[8deg] text-yellow/80" />
        <div className="relative p-5 sm:p-6 lg:p-7">
          <div className="flex flex-wrap items-center gap-2">
            {highlightPlaced ? (
              <span className="inline-flex items-center gap-1.5 bg-yellow px-2.5 py-1 font-condensed text-[0.7rem] font-extrabold uppercase tracking-[0.14em] text-navy">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Order placed
              </span>
            ) : null}
            <span
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 font-condensed text-[0.7rem] font-extrabold uppercase tracking-[0.14em]",
                cancelled ? "bg-white text-royal" : "bg-royal text-white",
              )}
            >
              {cancelled ? (
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {ORDER_STATUS_LABELS[order.status]}
            </span>
          </div>

          <p className="mt-4 font-condensed text-xs font-bold uppercase tracking-[0.2em] text-yellow">
            Order number
          </p>
          <h2 id="track-result-heading" className="display mt-1 break-all text-[clamp(2rem,5.5vw,3.2rem)] leading-none text-white">
            {order.orderNumber}
          </h2>
          <p className="mt-3 text-sm text-white/60">
            Placed {formatDateTime(order.placedAt)} · Last updated {formatDateTime(order.updatedAt)}
          </p>
          {autoNote ? <p className="mt-2 text-xs text-yellow/85">{autoNote}</p> : null}

          <button
            type="button"
            onClick={onReset}
            className="mt-5 inline-flex items-center gap-2 border-2 border-white/25 px-3.5 py-2 font-condensed text-sm font-bold uppercase tracking-[0.12em] text-white transition-colors hover:border-yellow hover:bg-yellow hover:text-navy"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Track another order
          </button>
        </div>
      </div>

      {/* Cancelled / pending-payment banner or pipeline */}
      {cancelled ? (
        <div role="status" className="flex items-start gap-3 border-2 border-royal bg-white p-4 sm:p-5">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center bg-royal text-white"
            aria-hidden="true"
          >
            <X className="h-5 w-5" />
          </span>
          <div>
            <p className="font-condensed text-base font-extrabold uppercase tracking-[0.12em] text-royal">
              {cancelledTitle}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-navy/70">{cancelledMessage}</p>
          </div>
        </div>
      ) : paymentPending ? (
        <div role="status" className="flex items-start gap-3 border-2 border-navy/25 bg-white p-4 sm:p-5">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center bg-yellow text-navy"
            aria-hidden="true"
          >
            <Clock className="h-5 w-5" />
          </span>
          <div>
            <p className="font-condensed text-base font-extrabold uppercase tracking-[0.12em] text-navy">
              Awaiting {methodLabel} payment
            </p>
            <p className="mt-1 text-sm leading-relaxed text-navy/70">
              We are waiting for {methodLabel} to confirm this payment. Your items stay reserved for
              a short time while the payment is pending. If it is not completed, the order is
              cancelled automatically and the reserved stock is released. Check this page again in
              a moment for the latest status.
            </p>
          </div>
        </div>
      ) : (
        <div className="border-2 border-navy/10 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-navy">
              Delivery progress
            </h3>
            <span className="font-condensed text-xs font-semibold uppercase tracking-[0.12em] text-navy/50">
              {currentIndex >= 0 ? `Stage ${currentIndex + 1} of ${PIPELINE.length}` : ""}
            </span>
          </div>

          <ol className="mt-5 grid grid-cols-5 gap-1.5 sm:gap-3">
            {PIPELINE.map((step, index) => {
              const done = currentIndex >= index;
              const current = currentIndex === index;
              return (
                <li key={step.status} className="flex flex-col items-center text-center">
                  <span
                    className={cn(
                      "flex h-10 w-10 items-center justify-center border-2 border-navy font-condensed text-sm font-extrabold transition-colors sm:h-11 sm:w-11",
                      current
                        ? "bg-yellow text-navy shadow-[3px_3px_0_0_#07112B]"
                        : done
                          ? "bg-navy text-yellow"
                          : "bg-white text-navy/35",
                    )}
                    aria-hidden="true"
                  >
                    {done && !current ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      String(index + 1).padStart(2, "0")
                    )}
                  </span>
                  <span
                    className={cn(
                      "mt-2 font-condensed text-[0.68rem] font-extrabold uppercase leading-tight tracking-[0.08em] sm:text-[0.8rem]",
                      current ? "text-navy" : done ? "text-navy/80" : "text-navy/40",
                    )}
                  >
                    {step.label}
                  </span>
                  <span className="mt-0.5 hidden text-[0.7rem] leading-snug text-navy/45 sm:block">
                    {step.hint}
                  </span>
                  <span className="sr-only">
                    {done ? (current ? "Current stage" : "Completed") : "Not yet reached"}
                  </span>
                </li>
              );
            })}
          </ol>

          <p className="mt-5 border-t border-navy/10 pt-4 text-xs leading-relaxed text-navy/50">
            {USE_MOCK
              ? "Demo tracking stages: orders are shown as placed and confirmed by the demo service. No real shipment is created."
              : "Stages update as the store team processes your order. Online orders are confirmed only after payment is verified."}
          </p>
        </div>
      )}

      {/* Items + totals */}
      <div className="grid gap-5 md:grid-cols-12">
        <div className="border-2 border-navy/10 bg-white md:col-span-7">
          <div className="flex items-center gap-2.5 border-b-2 border-navy/10 px-4 py-3.5 sm:px-5">
            <Package className="h-4 w-4 text-royal" aria-hidden="true" />
            <h3 className="font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-navy">
              Items ({order.itemCount})
            </h3>
          </div>
          <ul className="divide-y divide-navy/10">
            {order.items.map((item) => (
              <li key={`${item.productId}-${item.size}`} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                <div className="relative h-16 w-14 shrink-0 overflow-hidden border border-navy/10 bg-white">
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    fill
                    sizes="56px"
                    className="object-contain p-1"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-condensed text-base font-bold uppercase leading-tight tracking-wide text-navy">
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-xs text-navy/55">
                    Size {item.size} · Qty {item.quantity} · {formatNpr(item.unitPrice)} each
                  </p>
                </div>
                <p className="shrink-0 font-condensed text-base font-bold text-navy">
                  {formatNpr(item.lineTotal)}
                </p>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t-2 border-navy/10 px-4 py-4 text-sm sm:px-5">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-navy/60">Subtotal</dt>
              <dd className="font-condensed font-bold text-navy">{formatNpr(order.subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-navy/60">Delivery · {ZONE_LABELS[order.deliveryZone]}</dt>
              <dd className="font-condensed font-bold text-navy">
                {order.deliveryFee === 0 ? "Free" : formatNpr(order.deliveryFee)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-t border-navy/10 pt-2.5">
              <dt className="font-condensed text-base font-extrabold uppercase tracking-[0.12em] text-navy">
                Total
              </dt>
              <dd className="display text-3xl leading-none text-navy">{formatNpr(order.total)}</dd>
            </div>
          </dl>
        </div>

        <div className="space-y-5 md:col-span-5">
          {/* Payment */}
          <div className="border-2 border-navy/10 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2.5">
              <CreditCard className="h-4 w-4 text-royal" aria-hidden="true" />
              <h3 className="font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-navy">
                Payment
              </h3>
            </div>
            <dl className="mt-3.5 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-navy/60">Method</dt>
                <dd className="font-condensed font-bold uppercase tracking-wide text-navy">
                  {methodLabel}
                  {isOnline && order.paymentIsDemo ? " · Demo" : ""}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-navy/60">Status</dt>
                <dd>
                  <span
                    className={cn(
                      "inline-flex items-center px-2.5 py-1 font-condensed text-[0.7rem] font-extrabold uppercase tracking-[0.13em]",
                      order.paymentStatus === "paid"
                        ? "bg-yellow text-navy"
                        : order.paymentStatus === "unpaid"
                          ? "bg-navy text-white"
                          : order.paymentStatus === "pending"
                            ? "bg-navy/10 text-navy"
                            : "bg-royal text-white",
                    )}
                  >
                    {paidLabel}
                  </span>
                </dd>
              </div>
            </dl>
            <p className="mt-3.5 flex items-start gap-2 border-t border-navy/10 pt-3.5 text-xs leading-relaxed text-navy/60">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-royal" aria-hidden="true" />
              {order.paymentIsDemo ? (
                isOnline ? (
                  `${methodLabel} is a demo payment option. No real money was charged and no PIN or OTP was requested.`
                ) : (
                  "Cash on Delivery: payment would be collected on delivery. This demo order is unpaid and nothing will be shipped or collected."
                )
              ) : isOnline ? (
                order.paymentStatus === "pending" ? (
                  `We are waiting for ${methodLabel} to confirm this payment. This page shows the latest status from the store service.`
                ) : order.paymentStatus === "paid" ? (
                  `Payment was verified by ${methodLabel}.`
                ) : order.paymentStatus === "failed" ? (
                  `The ${methodLabel} payment did not complete, so the order was cancelled and any reserved stock was released.`
                ) : order.paymentStatus === "cancelled" ? (
                  `The ${methodLabel} payment was cancelled, so the order was cancelled and any reserved stock was released.`
                ) : order.paymentStatus === "expired" ? (
                  `The payment window expired before ${methodLabel} confirmed payment, so the order was cancelled and reserved stock was released.`
                ) : order.paymentStatus === "refunded" ? (
                  "This payment was marked as refunded by the store team."
                ) : (
                  "Payment status is confirmed by the store service."
                )
              ) : (
                "Payment is collected in cash when the order arrives."
              )}
            </p>
          </div>

          {/* Delivery */}
          <div className="border-2 border-navy/10 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 text-royal" aria-hidden="true" />
              <h3 className="font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-navy">
                Delivery details
              </h3>
            </div>
            <address className="mt-3.5 space-y-1 text-sm not-italic leading-relaxed text-navy/75">
              <p className="font-condensed text-base font-bold uppercase tracking-wide text-navy">
                {order.customer.fullName}
              </p>
              <p>{order.customer.phone}</p>
              {order.customer.email ? <p className="break-all">{order.customer.email}</p> : null}
              <p className="pt-1">
                {order.address.area}
                <br />
                {order.address.city}, {order.address.district}
                <br />
                {order.address.province}, Nepal
              </p>
              {order.address.landmark ? (
                <p className="text-navy/55">Landmark: {order.address.landmark}</p>
              ) : null}
            </address>
            <p className="mt-3.5 inline-flex items-center gap-1.5 bg-yellow px-2.5 py-1 font-condensed text-[0.7rem] font-extrabold uppercase tracking-[0.13em] text-navy">
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              {ZONE_LABELS[order.deliveryZone]}
            </p>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="border-2 border-navy/10 bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <Clock className="h-4 w-4 text-royal" aria-hidden="true" />
          <h3 className="font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-navy">
            Order timeline
          </h3>
        </div>
        {order.events.length > 0 ? (
          <ol className="mt-4 space-y-0">
            {[...order.events].reverse().map((event, index) => {
              const latest = index === 0;
              return (
                <li key={`${event.status}-${event.occurredAt}-${index}`} className="relative flex gap-4 pb-5 last:pb-0">
                  {index < order.events.length - 1 ? (
                    <span
                      aria-hidden="true"
                      className="absolute left-[11px] top-6 h-[calc(100%-1rem)] w-0.5 bg-navy/15"
                    />
                  ) : null}
                  <span
                    className={cn(
                      "relative mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-navy",
                      latest ? "bg-yellow text-navy" : "bg-white text-navy/50",
                    )}
                    aria-hidden="true"
                  >
                    {latest ? <CircleDot className="h-3.5 w-3.5" /> : <CircleCheck className="h-3.5 w-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <p className="font-condensed text-sm font-extrabold uppercase tracking-[0.12em] text-navy">
                      {ORDER_STATUS_LABELS[event.status]}
                      {latest ? (
                        <span className="ml-2 bg-navy px-1.5 py-0.5 text-[0.6rem] font-bold tracking-[0.12em] text-yellow">
                          Latest
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-navy/70">{event.message}</p>
                    <p className="mt-1 font-condensed text-xs font-semibold uppercase tracking-[0.1em] text-navy/45">
                      {formatDateTime(event.occurredAt)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="mt-3 text-sm text-navy/60">No timeline events have been recorded yet.</p>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/shop" className="btn btn-navy">
          <ReceiptText className="h-4 w-4" aria-hidden="true" />
          Continue shopping
        </Link>
        <Link href="/delivery-returns" className="btn btn-outline-dark">
          Delivery &amp; returns
        </Link>
      </div>
    </div>
  );
}
