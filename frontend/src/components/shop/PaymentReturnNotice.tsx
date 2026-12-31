"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock, TriangleAlert, XCircle } from "lucide-react";
import { cn, PAYMENT_METHOD_LABELS } from "@/lib/format";

type PaymentReturnStatus = "success" | "pending" | "failed" | "cancelled";

function isPaymentReturnStatus(value: string | null): value is PaymentReturnStatus {
  return value === "success" || value === "pending" || value === "failed" || value === "cancelled";
}

function gatewayLabel(value: string | null): string | null {
  if (value === "esewa" || value === "khalti" || value === "cod") {
    return PAYMENT_METHOD_LABELS[value];
  }
  return null;
}

const COPY: Record<
  PaymentReturnStatus,
  {
    title: string;
    tone: "success" | "pending" | "danger";
    icon: typeof CheckCircle2;
    message: (gateway: string | null, order: string | null) => string;
  }
> = {
  success: {
    title: "Payment successful",
    tone: "success",
    icon: CheckCircle2,
    message: (gateway, order) =>
      `Your ${gateway ?? "online"} payment was verified${order ? ` for order ${order}` : ""}. Your order is confirmed.`,
  },
  pending: {
    title: "Payment pending",
    tone: "pending",
    icon: Clock,
    message: (gateway, order) =>
      `We're waiting for ${gateway ?? "the payment provider"} to confirm${order ? ` order ${order}` : " your payment"}. Check your order status again in a moment — pending orders are cancelled automatically if payment is not completed.`,
  },
  failed: {
    title: "Payment failed",
    tone: "danger",
    icon: TriangleAlert,
    message: (gateway, order) =>
      `The ${gateway ?? "online"} payment could not be completed${order ? ` for order ${order}` : ""}. Any reserved stock has been released. You can try again from the shop.`,
  },
  cancelled: {
    title: "Payment cancelled",
    tone: "danger",
    icon: XCircle,
    message: (gateway, order) =>
      `The ${gateway ?? "online"} payment was cancelled${order ? ` and order ${order} was cancelled` : ""}. Any reserved stock has been released. You can try again from the shop.`,
  },
};

export function PaymentReturnNotice() {
  const searchParams = useSearchParams();
  const rawStatus = searchParams.get("payment");

  if (!isPaymentReturnStatus(rawStatus)) return null;

  const status = rawStatus;
  const gateway = gatewayLabel(searchParams.get("gateway"));
  const order = searchParams.get("order")?.trim() || null;
  const content = COPY[status];
  const Icon = content.icon;
  const isDanger = content.tone === "danger";

  return (
    <div className="border-b-2 border-navy/10 bg-white">
      <div className="shell py-4 sm:py-5">
        <div
          role={isDanger ? "alert" : "status"}
          className={cn(
            "flex flex-col gap-3 border-2 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5",
            content.tone === "success"
              ? "border-navy bg-yellow text-navy shadow-[4px_4px_0_0_#07112B]"
              : content.tone === "pending"
                ? "border-navy/20 bg-white text-navy"
                : "border-royal bg-white text-navy",
          )}
        >
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center",
                content.tone === "success"
                  ? "bg-navy text-yellow"
                  : content.tone === "pending"
                    ? "bg-yellow text-navy"
                    : "bg-royal text-white",
              )}
              aria-hidden="true"
            >
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="font-condensed text-base font-extrabold uppercase tracking-[0.12em]">
                {content.title}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-navy/75">
                {content.message(gateway, order)}
              </p>
            </div>
          </div>
          {order ? (
            <Link
              href={`/track-order?order=${encodeURIComponent(order)}`}
              className="btn btn-navy shrink-0 min-h-10 self-start px-4 text-sm sm:self-center"
            >
              Track order
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
