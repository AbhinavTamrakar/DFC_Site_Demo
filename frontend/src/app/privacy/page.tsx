import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CreditCard,
  Database,
  Eye,
  Info,
  LockKeyhole,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { PageHero } from "@/components/PageHero";
import { USE_MOCK } from "@/lib/services";

export const metadata: Metadata = {
  title: "Privacy",
  description: USE_MOCK
    ? "How the Dhangadhi FC demo store handles your information: what stays in your browser, what checkout sends to the store service, and what is never collected."
    : "How the Dhangadhi FC store handles your information: what stays in your browser, what checkout sends to the store service and payment provider, and what is never collected.",
};

const PAGE_LINKS = [
  { href: "#overview", label: "Overview" },
  { href: "#device-storage", label: "Storage on your device" },
  { href: "#what-you-share", label: "What you share" },
  { href: "#never-collected", label: "What is never collected" },
  { href: "#how-used", label: "How it is used" },
  { href: "#your-choices", label: "Your choices" },
  { href: "#demo-vs-live", label: USE_MOCK ? "Demo vs live backend" : "How the store works" },
];

const DEVICE_STORAGE = [
  {
    name: "Your bag",
    key: "dfc_cart_v1",
    where: "Local storage",
    purpose: "Remembers the products, sizes and quantities in your bag between visits on this device.",
    when: "Until you clear your bag or clear this site's data in your browser.",
  },
  {
    name: "Demo orders (mock mode only)",
    key: "dfc_mock_orders_v1",
    where: "Local storage",
    purpose:
      "Lets the mock service show an order you placed when you track it. It stores the order details you entered at checkout.",
    when: "Only when the demo runs in mock mode. Not used when a real backend is connected.",
  },
  {
    name: "Order tracking token",
    key: "dfc_tracking_tokens_v1",
    where: "Session storage",
    purpose:
      "Lets the tracking page open the order you just placed without re-entering your phone number.",
    when: "Cleared automatically when you close this browser tab.",
  },
  {
    name: "Matchday popup notice",
    key: "dfc_matchday_seen_v1",
    where: "Local storage",
    purpose:
      "Remembers which Dhangadhi FC matchday popups you have already seen, so the same match is not announced again. It stores only match ids.",
    when: "Until you clear this site's data in your browser. Sample previews are never stored.",
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PageHero
        eyebrow="Help & policies"
        crumbs={[{ label: "Home", href: "/" }, { label: "Privacy" }]}
        title={
          <>
            Privacy <span className="text-yellow">notice.</span>
          </>
        }
        description="What the Dhangadhi FC demo store keeps in your browser, what you share with the store service, and the information this site never asks for."
        watermark="PRIVACY"
      />

      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="shell grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Sidebar */}
          <aside className="lg:col-span-4">
            <div className="space-y-5 lg:sticky lg:top-24">
              <div data-reveal className="border-2 border-navy bg-yellow p-5 text-navy">
                <p className="flex items-center gap-2 font-condensed text-sm font-extrabold uppercase tracking-[0.13em]">
                  <Info className="h-4 w-4" aria-hidden="true" />
                  {USE_MOCK ? "Demo privacy notice" : "Privacy notice"}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-navy/80">
                  {USE_MOCK
                    ? "This notice explains how the frontend demo handles information today. It is written to be replaced by the club's final privacy policy once a live backend and real payments are connected."
                    : "This notice explains what the Dhangadhi FC storefront and its connected backend handle when you browse, place an order or pay online."}
                </p>
                <Link href="/contact" className="btn btn-navy mt-4 min-h-10 px-4 text-sm">
                  Privacy question
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <nav data-reveal data-reveal-delay="1" aria-label="On this page" className="border-2 border-navy/10 bg-white p-5">
                <p className="font-condensed text-xs font-extrabold uppercase tracking-[0.18em] text-royal">
                  On this page
                </p>
                <ul className="mt-3 space-y-2">
                  {PAGE_LINKS.map((link) => (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        className="font-condensed text-[0.98rem] font-semibold uppercase tracking-[0.1em] text-navy/70 transition-colors hover:text-royal"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </aside>

          {/* Content */}
          <div className="space-y-12 lg:col-span-8">
            <section data-reveal id="overview" className="scroll-mt-28" aria-labelledby="overview-heading">
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                Overview
              </p>
              <h2 id="overview-heading" className="display mt-3 text-[clamp(2.1rem,4.8vw,3.4rem)] text-navy">
                Short version: <span className="serif-accent font-normal text-royal">very little.</span>
              </h2>
              <div className="mt-4 space-y-4 text-[1.02rem] leading-relaxed text-navy/75">
                <p>
                  {USE_MOCK
                    ? "Dhangadhi FC's website is currently a frontend demo. There are no user accounts, no advertising trackers and no analytics scripts built into it."
                    : "Dhangadhi FC's storefront has no customer accounts, no advertising trackers and no third-party analytics scripts. Anonymous page-view counts help the club understand traffic."}
                </p>
                <p>
                  In mock mode, everything you do — adding to your bag, checking out and tracking
                  an order — stays in your own browser. Nothing is sent to a club server because
                  none is connected.
                </p>
                <p>
                  When the site is configured to use a REST backend, the actions below send the
                  details you enter to that backend so it can price your bag, place your order,
                  track it and answer your message.
                </p>
              </div>
            </section>

            <hr className="border-navy/10" />

            <section data-reveal id="device-storage" className="scroll-mt-28" aria-labelledby="storage-heading">
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                Storage on your device
              </p>
              <h2 id="storage-heading" className="display mt-3 text-[clamp(2.1rem,4.8vw,3.4rem)] text-navy">
                What stays in <span className="serif-accent font-normal text-royal">your browser.</span>
              </h2>
              <p className="mt-4 text-[1.02rem] leading-relaxed text-navy/75">
                The storefront uses your browser&apos;s local and session storage — not cookies —
                for these things:
              </p>

              <ul className="mt-6 space-y-4">
                {DEVICE_STORAGE.map((item) => (
                  <li key={item.key} className="border-2 border-navy/10 bg-white p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="flex items-center gap-2.5 font-condensed text-lg font-extrabold uppercase tracking-[0.08em] text-navy">
                        <Database className="h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
                        {item.name}
                      </h3>
                      <code className="border border-navy/15 bg-navy/[0.04] px-2 py-0.5 text-xs text-navy/70">
                        {item.key}
                      </code>
                    </div>
                    <dl className="mt-3 space-y-2 text-sm leading-relaxed">
                      <div className="sm:flex sm:gap-2">
                        <dt className="shrink-0 font-condensed font-bold uppercase tracking-[0.12em] text-royal">
                          Where:
                        </dt>
                        <dd className="text-navy/70">{item.where}</dd>
                      </div>
                      <div className="sm:flex sm:gap-2">
                        <dt className="shrink-0 font-condensed font-bold uppercase tracking-[0.12em] text-royal">
                          Why:
                        </dt>
                        <dd className="text-navy/70">{item.purpose}</dd>
                      </div>
                      <div className="sm:flex sm:gap-2">
                        <dt className="shrink-0 font-condensed font-bold uppercase tracking-[0.12em] text-royal">
                          Kept:
                        </dt>
                        <dd className="text-navy/70">{item.when}</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>
            </section>

            <hr className="border-navy/10" />

            <section data-reveal id="what-you-share" className="scroll-mt-28" aria-labelledby="share-heading">
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                What you share
              </p>
              <h2 id="share-heading" className="display mt-3 text-[clamp(2.1rem,4.8vw,3.4rem)] text-navy">
                Details you <span className="serif-accent font-normal text-royal">choose to give.</span>
              </h2>
              <p className="mt-4 text-[1.02rem] leading-relaxed text-navy/75">
                These are the details the checkout, tracking and contact forms ask for. In mock
                mode they stay in your browser; with a connected backend they are sent to the
                store service to complete the action you requested.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="border-2 border-navy/10 bg-white p-4 sm:p-5">
                  <span className="flex h-10 w-10 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                    <UserRound className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3 font-condensed text-lg font-extrabold uppercase tracking-[0.1em] text-navy">
                    Checkout (guest)
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-navy/70">
                    {[
                      "Full name",
                      "Mobile number",
                      "Email address (optional)",
                      "Delivery address: province, district, city, area, landmark (optional)",
                      "Delivery zone inside or outside Kathmandu Valley",
                      "Your bag items and chosen payment method",
                    ].map((item) => (
                      <li key={item} className="flex gap-2">
                        <span aria-hidden="true" className="text-royal">
                          •
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-2 border-navy/10 bg-white p-4 sm:p-5">
                  <span className="flex h-10 w-10 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3 font-condensed text-lg font-extrabold uppercase tracking-[0.1em] text-navy">
                    Contact form &amp; tracking
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-navy/70">
                    {[
                      "Contact form: your name, email, optional phone, topic and message",
                      "Tracking: your order number and the mobile number used at checkout",
                      "A short-lived tracking token kept in session storage after you place an order",
                    ].map((item) => (
                      <li key={item} className="flex gap-2">
                        <span aria-hidden="true" className="text-royal">
                          •
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <hr className="border-navy/10" />

            <section data-reveal id="never-collected" className="scroll-mt-28" aria-labelledby="never-heading">
              <div className="relative overflow-hidden border-2 border-navy bg-yellow p-5 text-navy sm:p-7">
                <div className="flex items-start gap-3">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center bg-navy text-yellow"
                    aria-hidden="true"
                  >
                    <LockKeyhole className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 id="never-heading" className="display text-[clamp(2rem,4.6vw,3rem)] leading-none text-navy">
                      What is <span className="serif-accent font-normal text-royal">never collected.</span>
                    </h2>
                    <p className="mt-3 max-w-xl text-sm leading-relaxed text-navy/80 sm:text-base">
                      The store never asks for, and this frontend never receives:
                    </p>
                  </div>
                </div>
                <ul className="mt-5 grid gap-2.5 text-sm leading-relaxed text-navy/85 sm:grid-cols-2 sm:text-base">
                  {[
                    "eSewa or Khalti PINs or passwords",
                    "One-time passwords (OTPs) or verification codes",
                    "Full card numbers or CVV codes",
                    "Bank account credentials or mobile banking passwords",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span
                        className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center bg-navy text-[0.6rem] font-bold text-yellow"
                        aria-hidden="true"
                      >
                        ✕
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-navy/75">
                  <CreditCard className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {USE_MOCK
                    ? "Online payments are demo only. When real wallet payments are added later, they will happen on the payment provider's own secure page — never by asking you to type a PIN or OTP here."
                    : "Online payments happen on eSewa or Khalti's own secure page and are verified by the store's backend — never by asking you to type a PIN or OTP here."}
                </p>
              </div>
            </section>

            <hr className="border-navy/10" />

            <section data-reveal id="how-used" className="scroll-mt-28" aria-labelledby="used-heading">
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                How it is used
              </p>
              <h2 id="used-heading" className="display mt-3 text-[clamp(2.1rem,4.8vw,3.4rem)] text-navy">
                Only to do what <span className="serif-accent font-normal text-royal">you asked.</span>
              </h2>
              <ul className="mt-5 space-y-3.5 text-[1.02rem] leading-relaxed text-navy/75">
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-2 w-2 shrink-0 bg-royal" aria-hidden="true" />
                  <p>
                    <strong className="font-semibold text-navy">Your bag and quote.</strong> The
                    store service uses your items and delivery zone to check prices and stock and
                    to calculate the delivery fee and total.
                  </p>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-2 w-2 shrink-0 bg-royal" aria-hidden="true" />
                  <p>
                    <strong className="font-semibold text-navy">Placing and tracking an order.</strong>{" "}
                    Your contact and address details are used to record the order and show its
                    status and demo delivery updates. Your phone number and order number (or
                    tracking token) are checked when you track an order.
                  </p>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-2 w-2 shrink-0 bg-royal" aria-hidden="true" />
                  <p>
                    <strong className="font-semibold text-navy">Answering your message.</strong>{" "}
                    The contact form details are used only to respond to your enquiry, including
                    partnership conversations.
                  </p>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-2 h-2 w-2 shrink-0 bg-royal" aria-hidden="true" />
                  <p>
                    <strong className="font-semibold text-navy">No selling, no ad tracking.</strong>{" "}
                    This frontend sets no advertising or analytics cookies and does not sell
                    information. When a live backend exists, sharing with delivery or payment
                    partners will be limited to what is needed to fulfil your order.
                  </p>
                </li>
              </ul>
            </section>

            <hr className="border-navy/10" />

            <section data-reveal id="your-choices" className="scroll-mt-28" aria-labelledby="choices-heading">
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                Your choices
              </p>
              <h2 id="choices-heading" className="display mt-3 text-[clamp(2.1rem,4.8vw,3.4rem)] text-navy">
                You stay in <span className="serif-accent font-normal text-royal">control.</span>
              </h2>
              <ul className="mt-5 space-y-3.5 text-[1.02rem] leading-relaxed text-navy/75">
                <li className="flex items-start gap-3">
                  <Trash2 className="mt-1 h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
                  <p>
                    <strong className="font-semibold text-navy">Clear your data at any time.</strong>{" "}
                    Empty your bag or clear this site&apos;s storage in your browser settings to
                    remove the bag, mock orders, tracking tokens and matchday popup history saved
                    on this device. If storage is unavailable, the matchday popup simply stays
                    dismissed for the current page and shows nothing else.
                  </p>
                </li>
                <li className="flex items-start gap-3">
                  <Eye className="mt-1 h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
                  <p>
                    <strong className="font-semibold text-navy">Only give what is needed.</strong>{" "}
                    Email and landmark are optional at checkout. On the contact form, phone is
                    optional. Never send sensitive documents or payment credentials through the
                    contact form.
                  </p>
                </li>
                <li className="flex items-start gap-3">
                  <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
                  <p>
                    <strong className="font-semibold text-navy">Ask a question.</strong> For
                    questions about the information handled by this demo, or to request access to
                    or deletion of an enquiry you sent to a connected backend, use the{" "}
                    <Link href="/contact" className="font-semibold text-royal underline decoration-2 underline-offset-2 hover:text-navy">
                      contact page
                    </Link>
                    .
                  </p>
                </li>
              </ul>
            </section>

            <hr className="border-navy/10" />

            <section data-reveal id="demo-vs-live" className="scroll-mt-28" aria-labelledby="live-heading">
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                {USE_MOCK ? "Demo vs live backend" : "How the store works"}
              </p>
              <h2 id="live-heading" className="display mt-3 text-[clamp(2.1rem,4.8vw,3.4rem)] text-navy">
                {USE_MOCK ? (
                  <>
                    What changes when the <span className="serif-accent font-normal text-royal">backend arrives.</span>
                  </>
                ) : (
                  <>
                    What the <span className="serif-accent font-normal text-royal">backend stores.</span>
                  </>
                )}
              </h2>
              <div className="mt-4 space-y-4 text-[1.02rem] leading-relaxed text-navy/75">
                <p>
                  In mock mode the bag, orders, tracking and matchday notice history all live in
                  your browser and disappear when you clear site data. No information leaves your
                  device. The matchday popup only reads the match list; it checks the date in your
                  browser using Nepal time and is never shown on the bag, checkout or order pages.
                </p>
                <p>
                  {USE_MOCK
                    ? "When the store is switched to its REST backend, the same forms send their details to the club's API so it can decide prices, stock, delivery fees, order status and payment status. The backend will keep order and contact records under the club's final privacy policy."
                    : "When the store runs on its REST backend, the same forms send their details to the club's API so it can decide prices, stock, delivery fees, order status and payment status. The backend stores order and contact records, and online payments are verified with eSewa or Khalti (the store never receives your wallet PIN or OTP)."}
                </p>
                <p>
                  No secrets, API keys or payment credentials are stored in this frontend. Only
                  public configuration values are used in the browser.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/delivery-returns" className="btn btn-navy">
                  Delivery &amp; returns
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/contact" className="btn btn-outline-dark">
                  Contact the club
                </Link>
              </div>
            </section>
          </div>
        </div>
      </section>
    </>
  );
}
