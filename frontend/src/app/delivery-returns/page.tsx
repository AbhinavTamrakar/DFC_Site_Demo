import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CircleCheck,
  Clock,
  CreditCard,
  Info,
  MapPin,
  PackageSearch,
  RotateCcw,
  ShieldCheck,
  Truck,
  Wallet,
} from "lucide-react";
import { PageHero } from "@/components/PageHero";
import { USE_MOCK } from "@/lib/services";

export const metadata: Metadata = {
  title: "Delivery & Returns",
  description: USE_MOCK
    ? "Dhangadhi FC demo store delivery zones, fees, payment options and the sample returns policy. Free delivery inside Kathmandu Valley, Rs 200 for the rest of Nepal (demo)."
    : "Dhangadhi FC store delivery zones, fees, payment options and returns policy. Free delivery inside Kathmandu Valley, Rs 200 for the rest of Nepal.",
};

const DELIVERY_ZONES = [
  {
    zone: "Inside Kathmandu Valley",
    areas: "Kathmandu, Lalitpur (Patan) and Bhaktapur districts",
    fee: "Free",
    feeNote: "Rs 0",
  },
  {
    zone: "Rest of Nepal",
    areas: "All other districts and areas of Nepal",
    fee: "Rs 200",
    feeNote: "Flat fee per order (demo)",
  },
];

const PAGE_LINKS = [
  { href: "#delivery", label: "Delivery" },
  { href: "#payments", label: "Payments" },
  { href: "#tracking", label: "Order tracking" },
  { href: "#returns", label: "Returns (sample)" },
  { href: "#help", label: "Questions" },
];

export default function DeliveryReturnsPage() {
  return (
    <>
      <PageHero
        eyebrow="Help & policies"
        crumbs={[{ label: "Home", href: "/" }, { label: "Delivery & Returns" }]}
        title={
          <>
            Delivery &amp; <span className="text-yellow">returns.</span>
          </>
        }
        description={
          USE_MOCK
            ? "How the demo store handles delivery zones, payment options and returns — and what a connected backend will decide when the store goes live."
            : "How the Dhangadhi FC store handles delivery zones, payment options, order tracking and returns."
        }
        watermark="HELP"
      />

      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="shell grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Sidebar */}
          <aside className="lg:col-span-4">
            <div className="space-y-5 lg:sticky lg:top-24">
              <div data-reveal className="border-2 border-navy bg-yellow p-5 text-navy">
                <p className="flex items-center gap-2 font-condensed text-sm font-extrabold uppercase tracking-[0.13em]">
                  <Info className="h-4 w-4" aria-hidden="true" />
                  {USE_MOCK ? "Demo store policy" : "Store policy"}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-navy/80">
                  {USE_MOCK
                    ? "Dhangadhi FC's storefront is currently a frontend demo. Nothing is charged, packed or shipped. The delivery fee and payment status shown at checkout are decided by the store service, not by this page."
                    : "The delivery fee and payment status shown at checkout are decided by the store service, not by this page. Online payments are verified with the selected wallet provider before an order is confirmed."}
                </p>
                <Link href="/shop" className="btn btn-navy mt-4 min-h-10 px-4 text-sm">
                  Visit the store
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
            {/* Delivery */}
            <section data-reveal id="delivery" className="scroll-mt-28" aria-labelledby="delivery-heading">
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                Delivery
              </p>
              <h2 id="delivery-heading" className="display mt-3 text-[clamp(2.1rem,4.8vw,3.4rem)] text-navy">
                Two zones. <span className="serif-accent font-normal text-royal">Simple fees.</span>
              </h2>
              <p className="mt-4 text-[1.02rem] leading-relaxed text-navy/75">
                Delivery is available across Nepal. The delivery fee depends on where the order is
                going, and the store service adds it to your order once you choose a zone at
                checkout.
              </p>

              <div className="mt-6 overflow-hidden border-2 border-navy bg-white">
                <div className="hidden grid-cols-12 gap-4 border-b-2 border-navy bg-navy px-5 py-3 font-condensed text-[0.7rem] font-bold uppercase tracking-[0.16em] text-yellow sm:grid">
                  <span className="col-span-4">Zone</span>
                  <span className="col-span-5">Where it covers</span>
                  <span className="col-span-3 text-right">Delivery fee</span>
                </div>
                <ul className="divide-y-2 divide-navy/10">
                  {DELIVERY_ZONES.map((row, index) => (
                    <li key={row.zone} className="grid gap-2 px-4 py-4 sm:grid-cols-12 sm:items-center sm:gap-4 sm:px-5">
                      <div className="flex items-center gap-3 sm:col-span-4">
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center bg-yellow text-navy"
                          aria-hidden="true"
                        >
                          {index === 0 ? <MapPin className="h-4 w-4" /> : <Truck className="h-4 w-4" />}
                        </span>
                        <p className="font-condensed text-lg font-extrabold uppercase leading-none tracking-wide text-navy">
                          {row.zone}
                        </p>
                      </div>
                      <p className="pl-12 text-sm leading-snug text-navy/65 sm:col-span-5 sm:pl-0">
                        {row.areas}
                      </p>
                      <p className="pl-12 font-condensed text-xl font-extrabold text-royal sm:col-span-3 sm:pl-0 sm:text-right">
                        {row.fee}
                        <span className="block font-condensed text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-navy/45">
                          {USE_MOCK ? row.feeNote : "Flat fee per order"}
                        </span>
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 flex items-start gap-3 border-2 border-navy/10 bg-white p-4 text-sm leading-relaxed text-navy/70 sm:p-5">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-royal" aria-hidden="true" />
                <p>
                  <strong className="font-semibold text-navy">Dispatch and delivery times.</strong>{" "}
                  {USE_MOCK
                    ? "No delivery timeline is promised in this demo, and no real dispatch takes place. When a real backend is connected, the club will confirm dispatch and delivery times here."
                    : "Delivery timelines depend on your district and are confirmed by the club after your order is placed."}{" "}
                  Orders are placed, confirmed, packed, shipped and delivered as shown on the{" "}
                  <Link href="/track-order" className="font-semibold text-royal underline decoration-2 underline-offset-2 hover:text-navy">
                    tracking page
                  </Link>
                  .
                </p>
              </div>
            </section>

            <hr className="border-navy/10" />

            {/* Payments */}
            <section data-reveal id="payments" className="scroll-mt-28" aria-labelledby="payments-heading">
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                Payments
              </p>
              <h2 id="payments-heading" className="display mt-3 text-[clamp(2.1rem,4.8vw,3.4rem)] text-navy">
                Pay your <span className="serif-accent font-normal text-royal">way.</span>
              </h2>
              <p className="mt-4 text-[1.02rem] leading-relaxed text-navy/75">
                {USE_MOCK
                  ? "Checkout offers three payment options. Online payments are shown as demo options: the demo simulates the result and never moves real money."
                  : "Checkout offers three payment options. eSewa and Khalti open their own secure payment page when enabled by the club; the store verifies the payment before confirming your order."}
              </p>

              <ul className="mt-6 grid gap-4 sm:grid-cols-3">
                <li className="border-2 border-navy bg-navy p-5 text-white">
                  <span className="flex h-10 w-10 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                    <Wallet className="h-5 w-5" />
                  </span>
                  <h3 className="display mt-4 text-2xl leading-none text-white">eSewa</h3>
                  <span className="mt-2 inline-flex bg-yellow px-2 py-0.5 font-condensed text-[0.66rem] font-extrabold uppercase tracking-[0.14em] text-navy">
                    {USE_MOCK ? "Demo online" : "Online wallet"}
                  </span>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/65">
                    {USE_MOCK
                      ? "Simulated wallet payment. No real money is charged and no PIN or OTP is ever requested."
                      : "Pay on eSewa's secure page. Your wallet PIN or OTP is entered only on eSewa, never on this site."}
                  </p>
                </li>
                <li className="border-2 border-navy bg-navy p-5 text-white">
                  <span className="flex h-10 w-10 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                    <CreditCard className="h-5 w-5" />
                  </span>
                  <h3 className="display mt-4 text-2xl leading-none text-white">Khalti</h3>
                  <span className="mt-2 inline-flex bg-yellow px-2 py-0.5 font-condensed text-[0.66rem] font-extrabold uppercase tracking-[0.14em] text-navy">
                    {USE_MOCK ? "Demo online" : "Online wallet"}
                  </span>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/65">
                    {USE_MOCK
                      ? "Simulated wallet payment. No real money is charged and no PIN or OTP is ever requested."
                      : "Pay on Khalti's secure page. Your wallet PIN or OTP is entered only on Khalti, never on this site."}
                  </p>
                </li>
                <li className="border-2 border-navy/15 bg-white p-5">
                  <span className="flex h-10 w-10 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                    <Banknote className="h-5 w-5" />
                  </span>
                  <h3 className="display mt-4 text-2xl leading-none text-navy">Cash on Delivery</h3>
                  <span className="mt-2 inline-flex bg-navy px-2 py-0.5 font-condensed text-[0.66rem] font-extrabold uppercase tracking-[0.14em] text-yellow">
                    Pay in cash
                  </span>
                  <p className="mt-2.5 text-sm leading-relaxed text-navy/65">
                    {USE_MOCK
                      ? "Pay the rider in cash when a real order arrives. In this demo nothing is delivered and no cash is collected."
                      : "Pay the rider in cash when your order is delivered. Cash on Delivery orders are confirmed immediately and stay unpaid until delivery."}
                  </p>
                </li>
              </ul>

              <div className="mt-5 border-2 border-navy bg-yellow p-5 text-navy">
                <p className="flex items-center gap-2 font-condensed text-sm font-extrabold uppercase tracking-[0.13em]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  What we will never ask for
                </p>
                <ul className="mt-3 grid gap-2 text-sm leading-relaxed text-navy/85 sm:grid-cols-2">
                  {[
                    "Your wallet PIN or password",
                    "An OTP or verification code",
                    "Full card numbers or CVV",
                    "Remote access to your device",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-navy/60">
                {USE_MOCK
                  ? "Payment status is decided by the store service. Demo online orders are recorded as paid (demo) without any real transaction; Cash on Delivery orders stay unpaid until cash is collected on delivery."
                  : "Payment status is verified by the store service. Online orders stay pending until eSewa or Khalti confirms the payment; Cash on Delivery orders stay unpaid until cash is collected on delivery."}
              </p>
            </section>

            <hr className="border-navy/10" />

            {/* Tracking */}
            <section data-reveal id="tracking" className="scroll-mt-28" aria-labelledby="tracking-heading">
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                Order tracking
              </p>
              <h2 id="tracking-heading" className="display mt-3 text-[clamp(2.1rem,4.8vw,3.4rem)] text-navy">
                Follow every <span className="serif-accent font-normal text-royal">stage.</span>
              </h2>
              <p className="mt-4 text-[1.02rem] leading-relaxed text-navy/75">
                Every order follows the same five stages. You can check progress with your order
                number and the mobile number used at checkout.
              </p>
              <ol className="mt-6 grid gap-3 sm:grid-cols-5">
                {["Placed", "Confirmed", "Packed", "Shipped", "Delivered"].map((stage, index) => (
                  <li key={stage} className="border-2 border-navy/10 bg-white p-3.5">
                    <span className="font-condensed text-xs font-bold tracking-[0.16em] text-royal">
                      0{index + 1}
                    </span>
                    <p className="mt-1 font-condensed text-lg font-extrabold uppercase leading-none tracking-wide text-navy">
                      {stage}
                    </p>
                  </li>
                ))}
              </ol>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/track-order" className="btn btn-navy">
                  <PackageSearch className="h-4 w-4" aria-hidden="true" />
                  Track an order
                </Link>
                <Link href="/contact?topic=store" className="btn btn-outline-dark">
                  Store support
                </Link>
              </div>
            </section>

            <hr className="border-navy/10" />

            {/* Returns */}
            <section data-reveal id="returns" className="scroll-mt-28" aria-labelledby="returns-heading">
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                Returns · Sample policy
              </p>
              <h2 id="returns-heading" className="display mt-3 text-[clamp(2.1rem,4.8vw,3.4rem)] text-navy">
                Changed your <span className="serif-accent font-normal text-royal">mind?</span>
              </h2>
              <p className="mt-4 text-[1.02rem] leading-relaxed text-navy/75">
                The returns policy below is a <strong className="font-semibold text-navy">sample</strong>{" "}
                for the demo store. It shows how returns would work once the club launches real
                sales; it is not a live contractual promise, and the demo does not process real
                returns or refunds.
              </p>

              <div className="mt-6 space-y-4">
                <div className="flex items-start gap-4 border-2 border-navy/10 bg-white p-4 sm:p-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                    <RotateCcw className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-condensed text-lg font-extrabold uppercase tracking-[0.1em] text-navy">
                      7-day returns window
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-navy/70">
                      Sample policy: request a return within 7 days of receiving your order.
                      Items must be unused, unwashed and in their original condition and
                      packaging, with any tags still attached.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 border-2 border-navy/10 bg-white p-4 sm:p-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                    <Truck className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-condensed text-lg font-extrabold uppercase tracking-[0.1em] text-navy">
                      Apparel and accessories
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-navy/70">
                      Sample policy: apparel (Home Jersey, Training Tee) must be unworn and
                      unwashed with tags attached. Accessories (Scarf, Cap, Mug) must be unused
                      and undamaged. For hygiene reasons, items showing signs of use may not
                      qualify once real sales begin.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 border-2 border-navy/10 bg-white p-4 sm:p-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                    <PackageSearch className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-condensed text-lg font-extrabold uppercase tracking-[0.1em] text-navy">
                      Damaged or wrong item
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-navy/70">
                      If a real order ever arrived damaged or incorrect, the sample policy is to
                      contact the club with your order number and a description so the item can be
                      replaced or refunded. In this demo, use the{" "}
                      <Link href="/contact?topic=store" className="font-semibold text-royal underline decoration-2 underline-offset-2 hover:text-navy">
                        contact form
                      </Link>{" "}
                      to tell us about the issue.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 border-2 border-navy/10 bg-white p-4 sm:p-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                    <Banknote className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-condensed text-lg font-extrabold uppercase tracking-[0.1em] text-navy">
                      Refunds
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-navy/70">
                      Sample policy: approved refunds would be issued to the original payment
                      method by the club&apos;s backend. Cash on Delivery orders would be refunded
                      by an agreed method. No real refunds are processed in this demo, and demo
                      online payments never move real money.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-start gap-3 border-2 border-dashed border-navy/25 bg-white p-4 text-sm leading-relaxed text-navy/65">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
                <p>
                  How to start a return (sample): choose the <strong>Store &amp; order support</strong>{" "}
                  topic on the contact form and include your order number, the item and the
                  reason. The club&apos;s real return instructions will replace this sample
                  before launch.
                </p>
              </div>
            </section>

            <hr className="border-navy/10" />

            {/* Help */}
            <section data-reveal id="help" className="scroll-mt-28" aria-labelledby="help-heading">
              <div className="relative overflow-hidden border-2 border-navy bg-yellow p-5 text-navy sm:p-7">
                <p className="eyebrow text-royal">Still have a question?</p>
                <h2 id="help-heading" className="display mt-3 text-[clamp(2rem,4.6vw,3rem)] text-navy">
                  Ask the <span className="serif-accent font-normal text-royal">club.</span>
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-navy/80 sm:text-base">
                  Send a message about an order, a return or anything else on this page. In this
                  demo the contact form is validated locally or by the connected service.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link href="/contact?topic=store" className="btn btn-navy">
                    Contact store support
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link href="/privacy" className="btn btn-outline-dark">
                    Read the privacy notice
                  </Link>
                </div>
              </div>
            </section>
          </div>
        </div>
      </section>
    </>
  );
}
