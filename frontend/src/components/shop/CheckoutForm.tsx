"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  Clock,
  CreditCard,
  Info,
  LoaderCircle,
  LockKeyhole,
  Package,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  TriangleAlert,
  Truck,
  UserRound,
  Wallet,
} from "lucide-react";
import { BrushStripes } from "@/components/BrushStripes";
import { EmptyState } from "@/components/EmptyState";
import { ErrorNotice } from "@/components/ErrorNotice";
import { saveTrackingToken } from "@/lib/cart/storage";
import { useCart } from "@/lib/cart/cart-context";
import { cn, formatNpr, normalizePhone, PAYMENT_METHOD_LABELS } from "@/lib/format";
import { api, USE_MOCK } from "@/lib/services";
import { getErrorMessage } from "@/lib/services/errors";
import type {
  CartItem,
  CartItemInput,
  CartQuote,
  DeliveryZone,
  PaymentMethod,
  PaymentMethods,
  PaymentRedirect,
  PlaceOrderResult,
} from "@/lib/types";

const PROVINCES = [
  "Koshi",
  "Madhesh",
  "Bagmati",
  "Gandaki",
  "Lumbini",
  "Karnali",
  "Sudurpashchim",
];

const PAYMENT_OPTIONS: Array<{
  value: PaymentMethod;
  label: string;
  online: boolean;
}> = [
  { value: "esewa", label: "eSewa", online: true },
  { value: "khalti", label: "Khalti", online: true },
  { value: "cod", label: "Cash on Delivery", online: false },
];

const FALLBACK_PAYMENT_METHODS: PaymentMethods = {
  esewa: { enabled: false, mode: null },
  khalti: { enabled: false, mode: null },
  cod: { enabled: true, mode: null },
};

function submitPaymentForm(payment: Extract<PaymentRedirect, { type: "form_post" }>): void {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = payment.url;
  form.acceptCharset = "UTF-8";
  form.style.display = "none";

  for (const [name, value] of Object.entries(payment.fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }

  document.body.appendChild(form);
  form.submit();
}

function redirectToPayment(payment: PaymentRedirect, delayMs = 0): void {
  const run = () => {
    if (payment.type === "form_post") {
      submitPaymentForm(payment);
    } else {
      window.location.assign(payment.url);
    }
  };

  if (delayMs > 0) {
    window.setTimeout(run, delayMs);
  } else {
    run();
  }
}

type FieldName =
  | "fullName"
  | "phone"
  | "email"
  | "deliveryZone"
  | "province"
  | "district"
  | "city"
  | "area"
  | "landmark"
  | "paymentMethod"
  | "confirmDemo";

type FieldErrors = Partial<Record<FieldName, string>>;

interface QuoteResult {
  key: string;
  quote: CartQuote | null;
  error: string | null;
}

interface FormState {
  fullName: string;
  phone: string;
  email: string;
  deliveryZone: DeliveryZone | "";
  province: string;
  district: string;
  city: string;
  area: string;
  landmark: string;
  paymentMethod: PaymentMethod;
  confirmDemo: boolean;
}

const INITIAL_FORM: FormState = {
  fullName: "",
  phone: "",
  email: "",
  deliveryZone: "",
  province: "",
  district: "",
  city: "",
  area: "",
  landmark: "",
  paymentMethod: "cod",
  confirmDemo: false,
};

const FIELD_ORDER: FieldName[] = [
  "fullName",
  "phone",
  "email",
  "deliveryZone",
  "province",
  "district",
  "city",
  "area",
  "landmark",
  "paymentMethod",
  "confirmDemo",
];

function toInputs(items: CartItem[]): CartItemInput[] {
  return items.map((item) => ({
    productId: item.productId,
    size: item.size,
    quantity: item.quantity,
  }));
}

function validate(form: FormState): FieldErrors {
  const errors: FieldErrors = {};
  const fullName = form.fullName.trim();
  if (fullName.length < 2) errors.fullName = "Enter your full name (at least 2 characters).";

  const phone = normalizePhone(form.phone);
  if (!phone) {
    errors.phone = "Enter the phone number for delivery updates.";
  } else if (!/^9\d{9}$/.test(phone)) {
    errors.phone = "Enter a valid 10-digit Nepal mobile number, for example 98XXXXXXXX.";
  }

  const email = form.email.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address, or leave this field blank.";
  }

  if (!form.deliveryZone) errors.deliveryZone = "Choose inside or outside Kathmandu Valley.";

  if (!form.province) errors.province = "Select your province.";
  if (form.district.trim().length < 2) errors.district = "Enter your district.";
  if (form.city.trim().length < 2) errors.city = "Enter your municipality or city.";
  if (form.area.trim().length < 3) errors.area = "Enter your ward, street or area.";

  if (!form.paymentMethod) errors.paymentMethod = "Choose a payment method.";

  if (!form.confirmDemo) {
    errors.confirmDemo = USE_MOCK
      ? "Please confirm that you understand this is a demo store."
      : "Please confirm your order details before continuing.";
  }

  return errors;
}

export function CheckoutForm() {
  const router = useRouter();
  const { items, hydrated, clearCart } = useCart();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState<PlaceOrderResult | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethods | null>(null);
  const [paymentMethodsError, setPaymentMethodsError] = useState(false);

  const [quoteReloadKey, setQuoteReloadKey] = useState(0);
  const [quoteResult, setQuoteResult] = useState<QuoteResult | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const deliveryZone = form.deliveryZone === "" ? null : form.deliveryZone;
  const inputs = useMemo(() => toInputs(items), [items]);
  const quoteKey = useMemo(
    () => `${JSON.stringify(inputs)}::${deliveryZone ?? "none"}::${quoteReloadKey}`,
    [inputs, deliveryZone, quoteReloadKey],
  );
  const hasItems = items.length > 0;

  /* ----------------------- Authoritative cart quote ----------------------- */
  // Only async callbacks write state. Loading / refreshing are derived from
  // whether the latest response matches the current bag and delivery zone.
  useEffect(() => {
    if (!hydrated || inputs.length === 0) return;

    let cancelled = false;
    api.shop
      .quoteCart({ items: inputs, deliveryZone })
      .then((nextQuote) => {
        if (cancelled) return;
        setQuoteResult({ key: quoteKey, quote: nextQuote, error: null });
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setQuoteResult({ key: quoteKey, quote: null, error: getErrorMessage(cause) });
      });

    return () => {
      cancelled = true;
    };
  }, [hydrated, inputs, deliveryZone, quoteKey]);

  /* --------------------------- Payment methods --------------------------- */
  useEffect(() => {
    let cancelled = false;
    api.payments
      .getMethods()
      .then((methods) => {
        if (cancelled) return;
        setPaymentMethods(methods);
        setPaymentMethodsError(false);
        setForm((current) =>
          current.paymentMethod !== "cod" && !methods[current.paymentMethod]?.enabled
            ? { ...current, paymentMethod: "cod" }
            : current,
        );
      })
      .catch(() => {
        if (cancelled) return;
        setPaymentMethods(FALLBACK_PAYMENT_METHODS);
        setPaymentMethodsError(true);
        setForm((current) => ({ ...current, paymentMethod: "cod" }));
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const quoteSettled = quoteResult !== null && quoteResult.key === quoteKey;
  const quote = hasItems ? (quoteResult?.quote ?? null) : null;
  const quoteError = hasItems && quoteSettled ? (quoteResult?.error ?? null) : null;
  const quoteLoading = hydrated && hasItems && quoteResult === null;
  const quoteRefreshing = hydrated && hasItems && quoteResult !== null && !quoteSettled;

  const methods = paymentMethods ?? FALLBACK_PAYMENT_METHODS;
  const methodsReady = paymentMethods !== null;
  const hasIssues = !!quote && quote.issues.length > 0;
  const selectedOption = PAYMENT_OPTIONS.find((option) => option.value === form.paymentMethod) ?? PAYMENT_OPTIONS[2];
  const selectedAvailable = methods[selectedOption.value]?.enabled ?? false;
  const selectedMode = methods[selectedOption.value]?.mode ?? null;
  const canSubmit =
    !submitting &&
    methodsReady &&
    selectedAvailable &&
    !quoteLoading &&
    !quoteRefreshing &&
    !quoteError &&
    !hasIssues &&
    !!quote &&
    quote.itemCount > 0;

  const setField = useCallback(
    <K extends keyof FormState>(name: FieldName, value: FormState[K]) => {
      setForm((current) => ({ ...current, [name]: value }));
      setErrors((current) => {
        if (!current[name]) return current;
        const next = { ...current };
        delete next[name];
        return next;
      });
      setFormError(null);
    },
    [],
  );

  const focusFirstError = (nextErrors: FieldErrors) => {
    const first = FIELD_ORDER.find((field) => nextErrors[field]);
    if (!first) return;
    const container = formRef.current;
    const target = container?.querySelector<HTMLElement>(`[data-field="${first}"]`);
    target?.focus({ preventScroll: false });
    target?.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validate(form);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError("Please fix the highlighted fields before placing your order.");
      focusFirstError(nextErrors);
      return;
    }

    if (form.deliveryZone === "") return;

    setSubmitting(true);
    setFormError(null);

    try {
      const result = await api.orders.placeOrder({
        customer: {
          fullName: form.fullName.trim(),
          phone: normalizePhone(form.phone),
          ...(form.email.trim() ? { email: form.email.trim() } : {}),
        },
        address: {
          province: form.province,
          district: form.district.trim(),
          city: form.city.trim(),
          area: form.area.trim(),
          ...(form.landmark.trim() ? { landmark: form.landmark.trim() } : {}),
        },
        deliveryZone: form.deliveryZone,
        paymentMethod: form.paymentMethod,
        items: toInputs(items),
      });

      saveTrackingToken(result.order.orderNumber, result.tracking.token);
      setPlaced(result);
      clearCart();
      if (result.payment) {
        redirectToPayment(result.payment, 60);
        return;
      }
      router.push(
        `/track-order?order=${encodeURIComponent(result.order.orderNumber)}&placed=1`,
      );
    } catch (cause: unknown) {
      setFormError(getErrorMessage(cause));
      setSubmitting(false);
      // If the cart became invalid, refresh the quote so the summary shows why.
      if (items.length > 0) setQuoteReloadKey((key) => key + 1);
      formRef.current?.querySelector<HTMLElement>('[role="alert"]')?.scrollIntoView({
        block: "center",
        behavior: "smooth",
      });
    }
  };

  const summaryLines = useMemo(() => quote?.lines ?? [], [quote]);

  /* ------------------------- Pre-hydration / loading ------------------------ */
  if (!hydrated) {
    return (
      <div role="status" aria-live="polite" aria-busy="true" className="shell py-12 sm:py-16">
        <span className="sr-only">Loading checkout…</span>
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="order-2 space-y-4 lg:order-1 lg:col-span-7">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-52 animate-pulse border-2 border-navy/10 bg-navy/[0.05]" />
            ))}
          </div>
          <div className="order-1 h-96 animate-pulse border-2 border-navy/10 bg-navy/[0.05] lg:order-2 lg:col-span-5" />
        </div>
      </div>
    );
  }

  /* ------------------------------ Order placed ------------------------------ */
  if (placed) {
    const payment = placed.payment;
    const gatewayLabel = payment ? PAYMENT_METHOD_LABELS[payment.gateway] : null;
    const trackHref = `/track-order?order=${encodeURIComponent(placed.order.orderNumber)}&placed=1`;

    return (
      <div className="shell py-12 sm:py-16">
        <div className="mx-auto max-w-2xl border-2 border-navy bg-yellow p-6 text-center text-navy shadow-[8px_8px_0_0_#07112B] sm:p-10">
          <span
            className="mx-auto flex h-14 w-14 items-center justify-center bg-navy text-yellow"
            aria-hidden="true"
          >
            {payment ? <LoaderCircle className="h-7 w-7 animate-spin" /> : <Check className="h-7 w-7" />}
          </span>
          <h2 className="display mt-5 text-4xl leading-none sm:text-5xl">
            {payment ? `Continue to ${gatewayLabel}.` : "Order placed."}
          </h2>
          {payment ? (
            <>
              <p className="mt-3 text-base leading-relaxed text-navy/80">
                Order{" "}
                <strong className="font-semibold text-navy">{placed.order.orderNumber}</strong> is
                reserved. Complete payment on {gatewayLabel}&apos;s secure page to confirm it —
                we&apos;ll bring you back to the shop with the result.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-navy/65">
                Taking you to {gatewayLabel} now. Your items stay reserved for 30 minutes while the
                payment is pending.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => redirectToPayment(payment)}
                  className="btn btn-navy"
                >
                  Continue to {gatewayLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <Link href={trackHref} className="btn btn-outline-dark">
                  Track order
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className="mt-3 text-base leading-relaxed text-navy/80">
                {placed.order.paymentIsDemo ? (
                  <>
                    Your demo order{" "}
                    <strong className="font-semibold text-navy">{placed.order.orderNumber}</strong>{" "}
                    has been recorded. Taking you to tracking…
                  </>
                ) : (
                  <>
                    Order{" "}
                    <strong className="font-semibold text-navy">{placed.order.orderNumber}</strong>{" "}
                    is confirmed. Pay cash when it arrives — taking you to tracking…
                  </>
                )}
              </p>
              <Link href={trackHref} className="btn btn-navy mt-6">
                Track order
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  /* --------------------------------- Empty --------------------------------- */
  if (items.length === 0) {
    return (
      <div className="shell py-12 sm:py-16 lg:py-20">
        <EmptyState
          eyebrow="Checkout"
          title="Nothing to check out yet"
          description="Your bag is empty, so there is nothing to order. Add something from the club store and come back here."
          icon={<ShoppingBag className="h-6 w-6" />}
          action={
            <>
              <Link href="/shop" className="btn btn-navy">
                Shop the collection
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/cart" className="btn btn-outline-dark">
                View bag
              </Link>
            </>
          }
        />
      </div>
    );
  }

  return (
    <div className="shell py-10 sm:py-14 lg:py-16">
      <div className="mb-7">
        <Link
          href="/cart"
          className="inline-flex items-center gap-2 font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-royal transition-colors hover:text-navy"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to bag
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* --------------------------- Summary --------------------------- */}
        <aside
          data-reveal
          className="order-1 lg:order-2 lg:col-span-5"
          aria-labelledby="checkout-summary-heading"
        >
          <div className="relative overflow-hidden border-2 border-navy bg-navy text-white lg:sticky lg:top-24">
            <BrushStripes className="pointer-events-none absolute -bottom-6 -right-1 h-36 w-24 rotate-[8deg] text-yellow/80" />
            <div className="relative">
              <div className="flex items-center justify-between gap-3 border-b border-white/15 px-5 py-4 sm:px-6">
                <div>
                  <p className="font-condensed text-xs font-bold uppercase tracking-[0.2em] text-yellow">
                    Order summary
                  </p>
                  <h2 id="checkout-summary-heading" className="display mt-1 text-3xl leading-none text-white">
                    Your order.
                  </h2>
                </div>
                <span className="shrink-0 border border-white/20 px-2.5 py-1 font-condensed text-[0.68rem] font-bold uppercase tracking-[0.14em] text-white/75">
                  {quote?.itemCount ?? items.reduce((sum, item) => sum + item.quantity, 0)}{" "}
                  {((quote?.itemCount ?? items.reduce((sum, item) => sum + item.quantity, 0)) === 1)
                    ? "item"
                    : "items"}
                </span>
              </div>

              {quoteError ? (
                <div className="p-5 sm:p-6">
                  <ErrorNotice
                    title="Could not load your order total"
                    message={`${quoteError} Your bag is still saved.`}
                    action={
                      <button
                        type="button"
                        onClick={() => setQuoteReloadKey((key) => key + 1)}
                        className="btn btn-navy min-h-10 px-4 text-sm"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        Try again
                      </button>
                    }
                  />
                </div>
              ) : quoteLoading || !quote ? (
                <div className="animate-pulse space-y-4 p-5 sm:p-6" role="status" aria-live="polite">
                  <span className="sr-only">Loading order summary…</span>
                  {[0, 1, 2].map((index) => (
                    <div key={index} className="flex gap-3">
                      <div className="h-16 w-14 shrink-0 bg-white/10" />
                      <div className="flex-1 space-y-2 py-1">
                        <div className="h-4 w-2/3 bg-white/10" />
                        <div className="h-3 w-1/3 bg-white/10" />
                      </div>
                    </div>
                  ))}
                  <div className="h-4 w-full bg-white/10" />
                </div>
              ) : (
                <>
                  <ul className="max-h-[19rem] divide-y divide-white/10 overflow-y-auto px-5 sm:px-6">
                    {summaryLines.map((line) => (
                      <li key={`${line.productId}::${line.size}`} className="flex gap-3 py-3.5">
                        <div className="relative h-16 w-14 shrink-0 overflow-hidden border border-white/15 bg-white">
                          {line.imageUrl ? (
                            <Image
                              src={line.imageUrl}
                              alt={line.name}
                              fill
                              sizes="56px"
                              className="object-contain p-1"
                            />
                          ) : null}
                          <span className="absolute -right-0 -top-0 flex h-5 min-w-5 items-center justify-center bg-yellow px-1 font-condensed text-[0.68rem] font-extrabold text-navy">
                            {line.quantity}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-condensed text-base font-bold uppercase leading-tight tracking-wide text-white">
                            {line.name}
                          </p>
                          <p className="mt-0.5 text-xs text-white/55">
                            Size {line.size} · {formatNpr(line.unitPrice)} each
                          </p>
                          {!line.inStock ? (
                            <p className="mt-1 text-xs font-semibold text-yellow">
                              Stock issue — adjust in your bag
                            </p>
                          ) : null}
                        </div>
                        <p className="shrink-0 font-condensed text-base font-bold text-white">
                          {formatNpr(line.lineTotal)}
                        </p>
                      </li>
                    ))}
                  </ul>

                  <dl className="space-y-2.5 border-t border-white/15 px-5 py-5 text-sm sm:px-6">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-white/65">Subtotal</dt>
                      <dd className="font-condensed text-base font-bold text-white">
                        {formatNpr(quote.subtotal)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-white/65">Delivery</dt>
                      <dd className="font-condensed text-base font-bold text-white">
                        {quote.deliveryFee === null ? (
                          <span className="text-sm font-semibold text-yellow">Choose a zone</span>
                        ) : quote.deliveryFee === 0 ? (
                          <span className="text-yellow">Free</span>
                        ) : (
                          formatNpr(quote.deliveryFee)
                        )}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 border-t border-white/15 pt-3">
                      <dt className="font-condensed text-base font-bold uppercase tracking-[0.12em] text-white">
                        Total
                      </dt>
                      <dd className="display text-4xl leading-none text-yellow">
                        {quote.total === null ? "—" : formatNpr(quote.total)}
                      </dd>
                    </div>
                    <p className="pt-1 text-xs leading-relaxed text-white/50">
                      {quoteRefreshing ? "Updating totals… " : ""}
                      {quote.deliveryNote}
                    </p>
                  </dl>

                  {hasIssues ? (
                    <div role="alert" className="border-t border-white/15 bg-yellow px-5 py-4 text-navy sm:px-6">
                      <p className="flex items-center gap-2 font-condensed text-sm font-extrabold uppercase tracking-[0.12em]">
                        <TriangleAlert className="h-4 w-4" aria-hidden="true" />
                        Your bag needs attention
                      </p>
                      <ul className="mt-1.5 space-y-1 text-sm leading-snug text-navy/80">
                        {quote.issues.map((issue, index) => (
                          <li key={`${issue.productId}-${index}`}>{issue.message}</li>
                        ))}
                      </ul>
                      <Link href="/cart" className="btn btn-navy mt-3 min-h-10 px-4 text-sm">
                        Update bag
                      </Link>
                    </div>
                  ) : null}
                </>
              )}

              <div className="border-t border-white/15 px-5 py-5 sm:px-6">
                <p className="flex items-start gap-2.5 text-sm leading-relaxed text-white/65">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-yellow" aria-hidden="true" />
                  <span>
                    {USE_MOCK ? (
                      <>
                        <strong className="font-semibold text-white">Demo checkout.</strong> No
                        real payment is taken, no order is shipped, and we never ask for a wallet
                        PIN, OTP, password or card number.
                      </>
                    ) : (
                      <>
                        <strong className="font-semibold text-white">Secure checkout.</strong>{" "}
                        Online payments are completed on eSewa or Khalti&apos;s secure page. We
                        never ask for your wallet PIN, OTP, password or card number on this site.
                      </>
                    )}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* ---------------------------- Form ---------------------------- */}
        <form
          ref={formRef}
          data-reveal
          data-reveal-delay="1"
          noValidate
          onSubmit={handleSubmit}
          className="order-2 space-y-6 lg:order-1 lg:col-span-7"
          aria-label="Checkout form"
        >
          {formError ? (
            <ErrorNotice title="Order not placed" message={formError} />
          ) : null}

          {!canSubmit && !quoteError && !hasIssues && !quoteLoading && !quoteRefreshing ? (
            <ErrorNotice
              title="Checkout paused"
              message="We could not confirm your bag total yet. Please review your bag or refresh the summary."
            />
          ) : null}

          {/* 01 Contact */}
          <FormSection
            step="01"
            title="Contact details"
            description="Guest checkout — no account needed. We only use these details for this order."
            icon={<UserRound className="h-5 w-5" />}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="fullName" className="field-label">
                  Full name <RequiredMark />
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  data-field="fullName"
                  type="text"
                  autoComplete="name"
                  className="field"
                  placeholder="e.g. Aayush Sharma"
                  value={form.fullName}
                  onChange={(event) => setField("fullName", event.target.value)}
                  aria-invalid={errors.fullName ? "true" : undefined}
                  aria-describedby={errors.fullName ? "fullName-error" : undefined}
                  disabled={submitting}
                  required
                />
                {errors.fullName ? <FieldError id="fullName-error" message={errors.fullName} /> : null}
              </div>

              <div>
                <label htmlFor="phone" className="field-label">
                  Mobile number <RequiredMark />
                </label>
                <input
                  id="phone"
                  name="phone"
                  data-field="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  className="field"
                  placeholder="98XXXXXXXX"
                  value={form.phone}
                  onChange={(event) => setField("phone", event.target.value)}
                  aria-invalid={errors.phone ? "true" : undefined}
                  aria-describedby={errors.phone ? "phone-error" : "phone-hint"}
                  disabled={submitting}
                  required
                />
                {errors.phone ? (
                  <FieldError id="phone-error" message={errors.phone} />
                ) : (
                  <p id="phone-hint" className="mt-1.5 text-xs leading-relaxed text-navy/50">
                    A 10-digit Nepal mobile number. Used for delivery updates and order tracking.
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="email" className="field-label">
                  Email <span className="font-medium normal-case tracking-normal text-navy/45">(optional)</span>
                </label>
                <input
                  id="email"
                  name="email"
                  data-field="email"
                  type="email"
                  autoComplete="email"
                  className="field"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(event) => setField("email", event.target.value)}
                  aria-invalid={errors.email ? "true" : undefined}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  disabled={submitting}
                />
                {errors.email ? <FieldError id="email-error" message={errors.email} /> : null}
              </div>
            </div>
          </FormSection>

          {/* 02 Delivery */}
          <FormSection
            step="02"
            title="Delivery"
            description="Choose where the order should go. Delivery fees are set by the store service."
            icon={<Truck className="h-5 w-5" />}
          >
            <fieldset>
              <legend className="field-label">
                Delivery zone <RequiredMark />
              </legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Delivery zone">
                {(
                  [
                    {
                      value: "inside_valley" as const,
                      title: "Inside Kathmandu Valley",
                      note: "Kathmandu, Lalitpur, Bhaktapur",
                      price: "Free delivery",
                    },
                    {
                      value: "outside_valley" as const,
                      title: "Rest of Nepal",
                      note: "All areas outside the Valley",
                      price: "Rs 200 delivery (demo)",
                    },
                  ] satisfies Array<{
                    value: DeliveryZone;
                    title: string;
                    note: string;
                    price: string;
                  }>
                ).map((zone) => {
                  const checked = form.deliveryZone === zone.value;
                  return (
                    <label
                      key={zone.value}
                      className={cn(
                        "relative flex cursor-pointer items-start gap-3 border-2 p-4 transition-colors focus-within:ring-2 focus-within:ring-royal focus-within:ring-offset-2",
                        checked
                          ? "border-navy bg-yellow text-navy shadow-[4px_4px_0_0_#07112B]"
                          : "border-navy/15 bg-white text-navy hover:border-navy",
                        errors.deliveryZone && "border-royal",
                      )}
                    >
                      <input
                        type="radio"
                        name="deliveryZone"
                        data-field="deliveryZone"
                        value={zone.value}
                        checked={checked}
                        onChange={() => setField("deliveryZone", zone.value)}
                        className="sr-only"
                        disabled={submitting}
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-navy",
                          checked ? "bg-navy" : "bg-white",
                        )}
                      >
                        {checked ? <span className="h-2 w-2 rounded-full bg-yellow" /> : null}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-condensed text-lg font-extrabold uppercase leading-none tracking-wide">
                          {zone.title}
                        </span>
                        <span className="mt-1.5 block text-sm leading-snug text-navy/65">{zone.note}</span>
                        <span className="mt-1.5 block font-condensed text-sm font-bold uppercase tracking-[0.1em] text-royal">
                          {zone.price}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {errors.deliveryZone ? (
                <FieldError id="deliveryZone-error" message={errors.deliveryZone} />
              ) : null}
            </fieldset>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="province" className="field-label">
                  Province <RequiredMark />
                </label>
                <select
                  id="province"
                  name="province"
                  data-field="province"
                  className="field"
                  value={form.province}
                  onChange={(event) => setField("province", event.target.value)}
                  aria-invalid={errors.province ? "true" : undefined}
                  aria-describedby={errors.province ? "province-error" : undefined}
                  disabled={submitting}
                  required
                >
                  <option value="">Select province</option>
                  {PROVINCES.map((province) => (
                    <option key={province} value={province}>
                      {province}
                    </option>
                  ))}
                </select>
                {errors.province ? <FieldError id="province-error" message={errors.province} /> : null}
              </div>

              <div>
                <label htmlFor="district" className="field-label">
                  District <RequiredMark />
                </label>
                <input
                  id="district"
                  name="district"
                  data-field="district"
                  type="text"
                  autoComplete="address-level2"
                  className="field"
                  placeholder="e.g. Kailali or Kathmandu"
                  value={form.district}
                  onChange={(event) => setField("district", event.target.value)}
                  aria-invalid={errors.district ? "true" : undefined}
                  aria-describedby={errors.district ? "district-error" : undefined}
                  disabled={submitting}
                  required
                />
                {errors.district ? <FieldError id="district-error" message={errors.district} /> : null}
              </div>

              <div>
                <label htmlFor="city" className="field-label">
                  Municipality / city <RequiredMark />
                </label>
                <input
                  id="city"
                  name="city"
                  data-field="city"
                  type="text"
                  autoComplete="address-level1"
                  className="field"
                  placeholder="e.g. Dhangadhi Sub-Metropolitan City"
                  value={form.city}
                  onChange={(event) => setField("city", event.target.value)}
                  aria-invalid={errors.city ? "true" : undefined}
                  aria-describedby={errors.city ? "city-error" : undefined}
                  disabled={submitting}
                  required
                />
                {errors.city ? <FieldError id="city-error" message={errors.city} /> : null}
              </div>

              <div>
                <label htmlFor="area" className="field-label">
                  Ward, street or area <RequiredMark />
                </label>
                <input
                  id="area"
                  name="area"
                  data-field="area"
                  type="text"
                  autoComplete="street-address"
                  className="field"
                  placeholder="e.g. Ward 4, Main Road"
                  value={form.area}
                  onChange={(event) => setField("area", event.target.value)}
                  aria-invalid={errors.area ? "true" : undefined}
                  aria-describedby={errors.area ? "area-error" : undefined}
                  disabled={submitting}
                  required
                />
                {errors.area ? <FieldError id="area-error" message={errors.area} /> : null}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="landmark" className="field-label">
                  Landmark{" "}
                  <span className="font-medium normal-case tracking-normal text-navy/45">(optional)</span>
                </label>
                <input
                  id="landmark"
                  name="landmark"
                  data-field="landmark"
                  type="text"
                  autoComplete="address-line2"
                  className="field"
                  placeholder="e.g. Near the clock tower"
                  value={form.landmark}
                  onChange={(event) => setField("landmark", event.target.value)}
                  disabled={submitting}
                />
              </div>
            </div>
          </FormSection>

          {/* 03 Payment */}
          <FormSection
            step="03"
            title="Payment"
            description={
              USE_MOCK
                ? "Online options are demo only. We never ask for a PIN, OTP, password or card details."
                : "Choose an available payment method. Online payments are completed on the provider's secure page."
            }
            icon={<CreditCard className="h-5 w-5" />}
          >
            <fieldset>
              <legend className="sr-only">Payment method</legend>
              <div className="space-y-3">
                {PAYMENT_OPTIONS.map((option) => {
                  const state = methods[option.value];
                  const available = state.enabled;
                  const checked = form.paymentMethod === option.value && available;
                  const Icon = option.value === "esewa" ? Wallet : option.value === "khalti" ? CreditCard : Banknote;
                  const tag = !available
                    ? "Unavailable"
                    : option.online
                      ? USE_MOCK
                        ? "Demo online"
                        : state.mode === "live"
                          ? "Live"
                          : "Sandbox"
                      : "Pay in cash";
                  const description = !available
                    ? `${option.label} is not available right now.`
                    : option.online
                      ? USE_MOCK
                        ? "Simulated wallet payment. No real money is charged."
                        : `Pay securely on ${option.label}'s checkout page.`
                      : USE_MOCK
                        ? "Pay the rider in cash when your order arrives (demo)."
                        : "Pay the rider in cash when your order arrives.";
                  return (
                    <label
                      key={option.value}
                      className={cn(
                        "flex items-start gap-3.5 border-2 p-4 transition-colors sm:gap-4",
                        available
                          ? "cursor-pointer focus-within:ring-2 focus-within:ring-royal focus-within:ring-offset-2"
                          : "cursor-not-allowed border-navy/10 bg-navy/[0.03] text-navy/45",
                        available &&
                          (checked
                            ? "border-navy bg-yellow text-navy shadow-[4px_4px_0_0_#07112B]"
                            : "border-navy/15 bg-white text-navy hover:border-navy"),
                      )}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        data-field="paymentMethod"
                        value={option.value}
                        checked={checked}
                        onChange={() => setField("paymentMethod", option.value)}
                        className="sr-only"
                        disabled={submitting || !available}
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                          available ? "border-navy" : "border-navy/25",
                          checked ? "bg-navy" : "bg-white",
                        )}
                      >
                        {checked ? <span className="h-2 w-2 rounded-full bg-yellow" /> : null}
                      </span>
                      <span
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center",
                          !available
                            ? "bg-navy/5 text-navy/35"
                            : checked
                              ? "bg-navy text-yellow"
                              : "bg-navy/5 text-royal",
                        )}
                        aria-hidden="true"
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span className="font-condensed text-lg font-extrabold uppercase leading-none tracking-wide">
                            {option.label}
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center px-2 py-0.5 font-condensed text-[0.64rem] font-extrabold uppercase tracking-[0.13em]",
                              !available
                                ? "bg-navy/10 text-navy/50"
                                : checked
                                  ? "bg-navy text-yellow"
                                  : "bg-yellow text-navy",
                            )}
                          >
                            {tag}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "mt-1.5 block text-sm leading-snug",
                            available ? "text-navy/70" : "text-navy/45",
                          )}
                        >
                          {description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {errors.paymentMethod ? (
                <FieldError id="paymentMethod-error" message={errors.paymentMethod} />
              ) : null}
            </fieldset>

            {!methodsReady ? (
              <p role="status" className="mt-3 flex items-center gap-2 text-xs text-navy/55">
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Checking payment options…
              </p>
            ) : paymentMethodsError ? (
              <p role="status" className="mt-3 text-xs leading-relaxed text-navy/60">
                We couldn&apos;t check online payment availability, so only Cash on Delivery is
                available right now.
              </p>
            ) : null}

            {selectedOption.online ? (
              USE_MOCK ? (
                <div className="mt-4 flex items-start gap-3 border-2 border-navy bg-white p-4 text-sm leading-relaxed text-navy/80">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-royal" aria-hidden="true" />
                  <p>
                    <strong className="font-semibold text-navy">
                      {selectedOption.label} is a demo payment method.
                    </strong>{" "}
                    Placing your order simulates a successful payment instantly. You will not leave
                    this site, no real money is charged, and you will never be asked for a{" "}
                    {selectedOption.label} PIN, OTP, password or card details.
                  </p>
                </div>
              ) : (
                <div className="mt-4 flex items-start gap-3 border-2 border-navy bg-white p-4 text-sm leading-relaxed text-navy/80">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-royal" aria-hidden="true" />
                  <p>
                    <strong className="font-semibold text-navy">
                      {selectedMode === "sandbox"
                        ? `${selectedOption.label} is in sandbox (test) mode.`
                        : `You'll continue to ${selectedOption.label} to pay.`}
                    </strong>{" "}
                    {selectedMode === "sandbox" ? "No real money will be charged. " : ""}
                    We never see or store your {selectedOption.label} PIN, OTP, password or card
                    details. Your order is confirmed only after {selectedOption.label} verifies the
                    payment.
                  </p>
                </div>
              )
            ) : (
              <div className="mt-4 flex items-start gap-3 border-2 border-navy bg-white p-4 text-sm leading-relaxed text-navy/80">
                <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-royal" aria-hidden="true" />
                <p>
                  {USE_MOCK ? (
                    <>
                      <strong className="font-semibold text-navy">Cash on Delivery.</strong> You
                      would normally pay the rider in cash when the order arrives. In this demo
                      store no real delivery takes place and no cash is collected.
                    </>
                  ) : (
                    <>
                      <strong className="font-semibold text-navy">Cash on Delivery.</strong> Pay the
                      rider in cash when your order arrives. Your order is confirmed now and marked
                      unpaid until delivery.
                    </>
                  )}
                </p>
              </div>
            )}
          </FormSection>

          {/* 04 Confirm */}
          <FormSection
            step="04"
            title="Confirm & place order"
            description={
              USE_MOCK
                ? "One last check. This demo does not create a real order or shipment."
                : "One last check. Review your details before continuing to payment."
            }
            icon={<Package className="h-5 w-5" />}
          >
            <div
              className={cn(
                "border-2 p-4 transition-colors",
                errors.confirmDemo ? "border-royal bg-white" : "border-navy/15 bg-white",
              )}
            >
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  id="confirmDemo"
                  type="checkbox"
                  name="confirmDemo"
                  data-field="confirmDemo"
                  checked={form.confirmDemo}
                  onChange={(event) => setField("confirmDemo", event.target.checked)}
                  aria-invalid={errors.confirmDemo ? "true" : undefined}
                  aria-describedby={errors.confirmDemo ? "confirmDemo-error" : undefined}
                  disabled={submitting}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[#07112B]"
                />
                <span className="text-sm leading-relaxed text-navy/80 sm:text-[0.95rem]">
                  {USE_MOCK ? (
                    <>
                      I understand this is a{" "}
                      <strong className="font-semibold text-navy">demo store</strong>. No real
                      payment will be taken, online payments are simulated, and no order will be
                      shipped.
                    </>
                  ) : selectedOption.online ? (
                    <>
                      I confirm my contact and delivery details are correct, and I understand this
                      order is confirmed only after{" "}
                      <strong className="font-semibold text-navy">{selectedOption.label}</strong>{" "}
                      payment is verified.
                    </>
                  ) : (
                    <>
                      I confirm my contact and delivery details are correct, and I understand
                      payment will be collected in cash on delivery.
                    </>
                  )}
                </span>
              </label>
              {errors.confirmDemo ? (
                <FieldError id="confirmDemo-error" message={errors.confirmDemo} />
              ) : null}
            </div>

            <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <ul className="space-y-1.5 text-sm text-navy/65">
                <li className="flex items-center gap-2">
                  <LockKeyhole className="h-4 w-4 text-royal" aria-hidden="true" />
                  {USE_MOCK
                    ? "Secure demo checkout — no card or wallet details collected"
                    : "Secure checkout — wallet details are entered only on the gateway page"}
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-royal" aria-hidden="true" />
                  {USE_MOCK
                    ? "Mock service: saved in this browser only"
                    : selectedOption.online
                      ? "Online orders are confirmed after payment is verified"
                      : "Order status is confirmed by the store service"}
                </li>
              </ul>
            </div>

            <button
              type="submit"
              disabled={!canSubmit || submitting}
              className="btn btn-yellow mt-6 min-h-14 w-full border-navy text-base shadow-[5px_5px_0_0_#07112B] hover:bg-white"
            >
              {submitting ? (
                <>
                  <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
                  {USE_MOCK
                    ? "Placing demo order…"
                    : selectedOption.online
                      ? `Redirecting to ${selectedOption.label}…`
                      : "Placing order…"}
                </>
              ) : (
                <>
                  <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                  {USE_MOCK
                    ? quote && quote.total !== null
                      ? `Place demo order · ${formatNpr(quote.total)}`
                      : "Place demo order"
                    : selectedOption.online
                      ? quote && quote.total !== null
                        ? `Pay with ${selectedOption.label} · ${formatNpr(quote.total)}`
                        : `Pay with ${selectedOption.label}`
                      : quote && quote.total !== null
                        ? `Place order · ${formatNpr(quote.total)}`
                        : "Place order"}
                </>
              )}
            </button>
            <p className="mt-3 text-center text-xs leading-relaxed text-navy/50">
              By placing this {USE_MOCK ? "demo " : ""}order you agree to the{" "}
              <Link href="/delivery-returns" className="font-semibold text-royal underline underline-offset-2">
                delivery &amp; returns policy
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="font-semibold text-royal underline underline-offset-2">
                privacy notice
              </Link>
              .
            </p>
            {!canSubmit && !submitting ? (
              <p className="mt-2 text-center text-xs font-semibold text-royal">
                {quoteError
                  ? "Fix the summary error above to enable ordering."
                  : hasIssues
                    ? "Update your bag before placing the order."
                    : quoteRefreshing || quoteLoading
                      ? "Confirming prices and delivery…"
                      : !methodsReady
                        ? "Checking payment options…"
                        : !selectedAvailable
                          ? "Choose an available payment method."
                          : "Ordering is unavailable right now."}
              </p>
            ) : null}
          </FormSection>
        </form>
      </div>
    </div>
  );
}

function FormSection({
  step,
  title,
  description,
  icon,
  children,
}: {
  step: string;
  title: string;
  description: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border-2 border-navy/10 bg-white p-5 sm:p-6 lg:p-7">
      <div className="flex items-start gap-4 border-b-2 border-navy/10 pb-5">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center bg-navy text-yellow"
          aria-hidden="true"
        >
          {icon}
        </span>
        <div className="min-w-0">
          <p className="font-condensed text-xs font-bold uppercase tracking-[0.2em] text-royal">
            Step {step}
          </p>
          <h2 className="display mt-1 text-[1.7rem] leading-none text-navy sm:text-[2rem]">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-navy/60">{description}</p>
        </div>
      </div>
      <div className="pt-6">{children}</div>
    </section>
  );
}

function RequiredMark() {
  return (
    <span className="ml-1 font-semibold text-royal" aria-hidden="true">
      *
    </span>
  );
}

function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} role="alert" className="mt-2 flex items-start gap-1.5 text-sm font-medium leading-snug text-royal">
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}
