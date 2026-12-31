import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CreditCard, Info, PackageSearch, ShieldCheck, Truck } from "lucide-react";
import { BrushStripes } from "@/components/BrushStripes";
import { EmptyState } from "@/components/EmptyState";
import { ProductCard } from "@/components/ProductCard";
import { PaymentReturnNotice } from "@/components/shop/PaymentReturnNotice";
import { SHOP_CATEGORIES, isProductCategory } from "@/lib/catalog";
import { cn } from "@/lib/format";
import { api, USE_MOCK } from "@/lib/services";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "The Dhangadhi FC club store: home jersey, training tee, scarf, cap and mug. Jerseys and merch only — no tickets.",
};

interface ShopPageProps {
  searchParams: Promise<{
    category?: string | string[];
    payment?: string | string[];
    order?: string | string[];
    gateway?: string | string[];
  }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const rawCategory = Array.isArray(params.category) ? params.category[0] : params.category;
  const activeCategory = rawCategory && isProductCategory(rawCategory) ? rawCategory : null;

  const [products, allProducts, paymentMethods] = await Promise.all([
    api.shop.listProducts(activeCategory ?? undefined),
    api.shop.listProducts(),
    api.payments.getMethods(),
  ]);

  const onlineLabels = [
    paymentMethods.esewa.enabled ? "eSewa" : null,
    paymentMethods.khalti.enabled ? "Khalti" : null,
  ].filter((label): label is string => label !== null);
  const onlineEnabled = onlineLabels.length > 0;

  const activeLabel = SHOP_CATEGORIES.find((category) => category.value === activeCategory)?.label;
  const filters = [
    { value: null, label: "All items", href: "/shop" },
    ...SHOP_CATEGORIES.map((category) => ({
      value: category.value,
      label: category.label,
      href: `/shop?category=${category.value}`,
    })),
  ];

  return (
    <>
      {/* Store hero */}
      <section className="relative isolate overflow-hidden border-b-2 border-navy bg-yellow text-navy">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -right-24 -top-16 h-[30rem] w-[30rem] rotate-[20deg] bg-white/35" />
          <div className="dot-grid absolute bottom-6 left-[4%] h-32 w-44 text-navy/20" />
          <BrushStripes className="absolute right-[4%] top-8 hidden h-36 w-24 rotate-[8deg] text-royal/35 lg:block" />
        </div>

        <div className="shell relative grid gap-10 py-11 sm:py-14 lg:grid-cols-12 lg:items-center lg:gap-8 lg:py-16">
          <div className="lg:col-span-7">
            <nav aria-label="Breadcrumb" className="mb-7">
              <ol className="flex items-center gap-1.5 font-condensed text-[0.8rem] font-semibold uppercase tracking-[0.14em] text-navy/55">
                <li>
                  <Link href="/" className="transition-colors hover:text-royal">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true" className="text-royal">
                  /
                </li>
                <li className="text-navy" aria-current="page">
                  Shop
                </li>
              </ol>
            </nav>

            <p className="eyebrow text-royal">
              <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
              {USE_MOCK ? "Club store · Demo" : "Club store"}
            </p>
            <h1 className="display mt-4 text-[clamp(3rem,10vw,7rem)] text-navy">
              Wear the{" "}
              <span className="serif-accent block font-normal text-royal sm:inline">
                badge.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-navy/75 sm:text-lg">
              The yellow-and-blue collection: a home jersey, training tee, scarf, cap and mug.
              Jerseys and merch only — the store does not sell match tickets.
            </p>

            <ul className="mt-7 flex flex-wrap gap-2">
              {["Jerseys & merch only", "No tickets", "Sizes S–XXL", "Guest checkout"].map((item) => (
                <li
                  key={item}
                  className="border-2 border-navy bg-white px-3 py-1.5 font-condensed text-[0.78rem] font-extrabold uppercase tracking-[0.12em] text-navy"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5">
            <div className="relative mx-auto w-full max-w-[330px] px-2 pb-7 pt-4 sm:max-w-[380px]">
              <div
                aria-hidden="true"
                className="absolute inset-x-8 bottom-10 top-8 rotate-[4deg] bg-navy"
              />
              <div className="relative -rotate-[2deg] border-2 border-navy bg-white p-5 shadow-[10px_12px_0_0_#104B8F] sm:p-6">
                <div className="flex items-center justify-between font-condensed text-[0.66rem] font-bold uppercase tracking-[0.18em] text-navy/60">
                  <span>Home kit</span>
                  <span>Est. 2021</span>
                </div>
                <div className="relative mx-auto mt-2 aspect-[4/5] w-[86%]">
                  <Image
                    src="/images/jersey.png"
                    alt="Dhangadhi FC yellow home jersey with blue trim and crest"
                    fill
                    priority
                    sizes="(min-width: 1024px) 280px, 70vw"
                    className="object-contain"
                  />
                </div>
                <div className="mt-3 flex items-end justify-between gap-3 border-t-2 border-navy/10 pt-3">
                  <div>
                    <p className="font-condensed text-[0.66rem] font-bold uppercase tracking-[0.16em] text-royal">
                      Home Jersey
                    </p>
                    <p className="display text-2xl leading-none text-navy">Rs 1,500</p>
                  </div>
                  <span className="bg-navy px-2.5 py-1 font-condensed text-[0.66rem] font-extrabold uppercase tracking-[0.14em] text-yellow">
                    S–XXL
                  </span>
                </div>
              </div>
              <div className="absolute -bottom-1 -left-1 rotate-[-4deg] bg-navy px-3 py-1.5 font-condensed text-[0.72rem] font-extrabold uppercase tracking-[0.15em] text-yellow shadow-[4px_4px_0_0_#FFFFFF] sm:-left-3">
                Home jersey · Rs 1,500
              </div>
            </div>
          </div>
        </div>
      </section>

      <Suspense fallback={null}>
        <PaymentReturnNotice />
      </Suspense>

      {/* Store notice strip */}
      <div className="border-b-2 border-navy/10 bg-navy text-white">
        <div className="shell flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5 text-sm leading-snug text-white/80">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-yellow" aria-hidden="true" />
            {USE_MOCK ? (
              <span>
                <strong className="font-semibold text-white">Demo storefront.</strong> No real
                payments are taken and no orders are shipped. Online payments are demo only.
              </span>
            ) : onlineEnabled ? (
              <span>
                <strong className="font-semibold text-white">Secure storefront.</strong> Online
                payments are verified by the payment provider before an order is confirmed, and Cash
                on Delivery is available across Nepal.
              </span>
            ) : (
              <span>
                <strong className="font-semibold text-white">Cash on Delivery storefront.</strong>{" "}
                Online payments are not enabled right now. Place an order and pay cash on delivery.
              </span>
            )}
          </p>
          <div className="flex shrink-0 flex-wrap gap-x-5 gap-y-1 font-condensed text-[0.72rem] font-bold uppercase tracking-[0.14em] text-yellow">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              Free in Kathmandu Valley
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Never asks for PIN or OTP
            </span>
          </div>
        </div>
      </div>

      {/* Products */}
      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="shell">
          <div data-reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                {activeLabel ? activeLabel : "The collection"}
              </p>
              <h2 className="display mt-3 text-[clamp(2.2rem,5.6vw,4.4rem)] text-navy">
                {activeLabel ? (
                  <>
                    {activeLabel}{" "}
                    <span className="serif-accent font-normal text-royal">range.</span>
                  </>
                ) : (
                  <>
                    Five pieces.{" "}
                    <span className="serif-accent font-normal text-royal">One badge.</span>
                  </>
                )}
              </h2>
            </div>
            <p className="font-condensed text-sm font-bold uppercase tracking-[0.14em] text-navy/50">
              {products.length} {products.length === 1 ? "product" : "products"}
              {activeCategory ? ` · ${allProducts.length} in total` : ""}
            </p>
          </div>

          <nav aria-label="Product categories" className="mt-6">
            <ul className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              {filters.map((filter) => {
                const active = filter.value === activeCategory;
                const count =
                  filter.value === null
                    ? allProducts.length
                    : allProducts.filter((product) => product.category === filter.value).length;
                return (
                  <li key={filter.label} className="shrink-0">
                    <Link
                      href={filter.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-flex h-11 items-center gap-2 border-2 px-4 font-condensed text-sm font-extrabold uppercase tracking-[0.13em] transition-colors",
                        active
                          ? "border-navy bg-navy text-yellow"
                          : "border-navy/15 bg-white text-navy hover:border-navy hover:bg-yellow",
                      )}
                    >
                      {filter.label}
                      <span
                        className={cn(
                          "rounded-full px-1.5 text-[0.68rem] font-bold",
                          active ? "bg-yellow text-navy" : "bg-navy/10 text-navy/70",
                        )}
                      >
                        {count}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {products.length > 0 ? (
            <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3">
              {products.map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              className="mt-8"
              eyebrow="Club store"
              title="Nothing in this category yet"
              description="Products will appear here as soon as they are available. Try another category or view the full collection."
              icon={<PackageSearch className="h-6 w-6" />}
              action={
                <Link href="/shop" className="btn btn-navy">
                  View all products
                </Link>
              }
            />
          )}

          {/* Store info */}
          <div data-reveal className="mt-14 grid gap-5 border-t-2 border-navy/10 pt-8 sm:grid-cols-3 sm:gap-6">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                <Truck className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-condensed text-base font-extrabold uppercase tracking-[0.12em] text-navy">
                  Delivery in Nepal
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-navy/65">
                  Free inside Kathmandu Valley. Rs 200 for the rest of Nepal. Delivery is confirmed
                  by the service at checkout.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                <CreditCard className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-condensed text-base font-extrabold uppercase tracking-[0.12em] text-navy">
                  Payment options
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-navy/65">
                  {USE_MOCK ? (
                    <>
                      eSewa, Khalti or Cash on Delivery. eSewa and Khalti are demo options only — no
                      real money is ever charged.
                    </>
                  ) : onlineEnabled ? (
                    <>
                      {onlineLabels.join(", ")} or Cash on Delivery. Online payments are completed
                      on the provider&apos;s secure checkout — we never see your wallet PIN or OTP.
                    </>
                  ) : (
                    <>
                      Cash on Delivery is available right now. Online payments are not enabled at
                      the moment.
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-yellow text-navy" aria-hidden="true">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-condensed text-base font-extrabold uppercase tracking-[0.12em] text-navy">
                  Simple and private
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-navy/65">
                  Guest checkout only. We never ask for a wallet PIN, OTP, password or card details
                  on this site. Read the{" "}
                  <Link href="/delivery-returns" className="font-semibold text-royal underline decoration-2 underline-offset-2 hover:text-navy">
                    delivery &amp; returns policy
                  </Link>
                  .
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
