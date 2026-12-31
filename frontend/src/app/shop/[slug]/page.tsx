import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Check,
  ChevronRight,
  CreditCard,
  Info,
  ShieldCheck,
  Truck,
  Undo2,
} from "lucide-react";
import { BrushStripes } from "@/components/BrushStripes";
import { ProductCard } from "@/components/ProductCard";
import { AddToCartForm } from "@/components/shop/AddToCartForm";
import { SHOP_CATEGORY_LABELS } from "@/lib/catalog";
import { formatNpr } from "@/lib/format";
import { api, USE_MOCK } from "@/lib/services";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const product = await api.shop.getProduct(slug);
    if (!product) return { title: "Product not found" };
    return {
      title: `${product.name} — ${USE_MOCK ? "Demo Store" : "Dhangadhi FC Store"}`,
      description: product.description,
      openGraph: {
        title: `${product.name} | Dhangadhi FC Store`,
        description: product.description,
        images: [product.imageUrl],
      },
    };
  } catch {
    return { title: "Shop" };
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await api.shop.getProduct(slug);

  if (!product) notFound();

  const allProducts = await api.shop.listProducts();
  const related = allProducts.filter((item) => item.id !== product.id).slice(0, 3);
  const soldOut = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  return (
    <>
      {/* Breadcrumb bar */}
      <div className="border-b border-white/10 bg-navy text-white">
        <div className="shell flex min-h-12 items-center py-2.5">
          <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 font-condensed text-[0.78rem] font-semibold uppercase tracking-[0.13em] text-white/55">
              <li>
                <Link href="/" className="transition-colors hover:text-yellow">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-3.5 w-3.5 text-yellow" />
              </li>
              <li>
                <Link href="/shop" className="transition-colors hover:text-yellow">
                  Shop
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-3.5 w-3.5 text-yellow" />
              </li>
              <li>
                <Link
                  href={`/shop?category=${product.category}`}
                  className="transition-colors hover:text-yellow"
                >
                  {SHOP_CATEGORY_LABELS[product.category]}
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-3.5 w-3.5 text-yellow" />
              </li>
              <li className="max-w-[11rem] truncate text-white sm:max-w-none" aria-current="page">
                {product.name}
              </li>
            </ol>
          </nav>
        </div>
      </div>

      <section className="bg-white py-10 sm:py-14 lg:py-20">
        <div className="shell">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Gallery */}
            <div data-reveal className="lg:col-span-6">
              <div className="lg:sticky lg:top-24">
                <div className="relative aspect-[4/5] overflow-hidden border-2 border-navy bg-white">
                  <div
                    aria-hidden="true"
                    className="absolute -right-12 -top-12 h-44 w-44 rotate-12 bg-yellow"
                  />
                  <div
                    aria-hidden="true"
                    className="dot-grid absolute bottom-5 left-5 h-28 w-36 text-royal/25"
                  />
                  <BrushStripes className="absolute left-5 top-5 h-24 w-14 rotate-[8deg] text-royal/25" />
                  <Image
                    src={product.imageUrl}
                    alt={product.imageAlt}
                    fill
                    priority
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="relative z-10 object-contain p-6 sm:p-10 lg:p-12"
                  />
                  <span className="absolute left-4 top-4 z-20 bg-navy px-3 py-1.5 font-condensed text-[0.7rem] font-extrabold uppercase tracking-[0.15em] text-yellow">
                    {SHOP_CATEGORY_LABELS[product.category]}
                  </span>
                  {soldOut ? (
                    <span className="absolute right-4 top-4 z-20 bg-navy px-3 py-1.5 font-condensed text-[0.7rem] font-extrabold uppercase tracking-[0.15em] text-white">
                      Sold out
                    </span>
                  ) : null}
                  <span className="absolute bottom-4 right-4 z-20 border-2 border-navy bg-white px-3 py-1.5 font-condensed text-[0.7rem] font-extrabold uppercase tracking-[0.14em] text-navy">
                    Demo product
                  </span>
                </div>

                <ul className="mt-5 grid gap-3 sm:grid-cols-3">
                  <li className="flex items-center gap-2.5 border-2 border-navy/10 p-3 text-sm text-navy/75">
                    <Truck className="h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
                    Free in Kathmandu Valley
                  </li>
                  <li className="flex items-center gap-2.5 border-2 border-navy/10 p-3 text-sm text-navy/75">
                    <CreditCard className="h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
                    eSewa · Khalti · COD
                  </li>
                  <li className="flex items-center gap-2.5 border-2 border-navy/10 p-3 text-sm text-navy/75">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
                    Never asks for a PIN or OTP
                  </li>
                </ul>
              </div>
            </div>

            {/* Details */}
            <div data-reveal data-reveal-delay="1" className="lg:col-span-6">
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                Dhangadhi FC · {SHOP_CATEGORY_LABELS[product.category]}
              </p>
              <h1 className="display mt-3 text-[clamp(2.6rem,7vw,4.6rem)] text-navy">
                {product.name}
              </h1>

              <div className="mt-5 flex flex-wrap items-end gap-x-4 gap-y-2">
                <p className="display text-[2.6rem] leading-none text-navy sm:text-5xl">
                  {formatNpr(product.price)}
                </p>
                <span
                  className={
                    soldOut
                      ? "mb-1 bg-navy px-2.5 py-1 font-condensed text-[0.72rem] font-extrabold uppercase tracking-[0.14em] text-white"
                      : lowStock
                        ? "mb-1 bg-yellow px-2.5 py-1 font-condensed text-[0.72rem] font-extrabold uppercase tracking-[0.14em] text-navy"
                        : "mb-1 bg-yellow px-2.5 py-1 font-condensed text-[0.72rem] font-extrabold uppercase tracking-[0.14em] text-navy"
                  }
                >
                  {soldOut
                    ? "Out of stock"
                    : lowStock
                      ? `Only ${product.stock} left`
                      : "In stock"}
                </span>
              </div>
              <p className="mt-2 font-condensed text-xs font-semibold uppercase tracking-[0.14em] text-navy/45">
                {USE_MOCK ? "Demo price" : "Price"} · Final price, stock and delivery are confirmed
                by the service
              </p>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-navy/75 sm:text-[1.06rem]">
                {product.description}
              </p>

              <div className="mt-7 border-t-2 border-navy/10 pt-7">
                <AddToCartForm key={product.id} product={product} />
              </div>

              <div className="mt-8 grid gap-4 border-t-2 border-navy/10 pt-7 sm:grid-cols-2">
                <div>
                  <h2 className="font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-navy">
                    Product details
                  </h2>
                  <ul className="mt-3 space-y-2">
                    {product.details.map((detail) => (
                      <li key={detail} className="flex items-start gap-2 text-sm leading-snug text-navy/70">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
                        {detail}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h2 className="font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-navy">
                    Delivery &amp; returns
                  </h2>
                  <ul className="mt-3 space-y-2.5 text-sm leading-snug text-navy/70">
                    <li className="flex items-start gap-2">
                      <Truck className="mt-0.5 h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
                      Free inside Kathmandu Valley; Rs 200 for the rest of Nepal
                      {USE_MOCK ? " (demo)" : ""}.
                    </li>
                    <li className="flex items-start gap-2">
                      <Undo2 className="mt-0.5 h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
                      Sample returns policy: 7 days, unused items.{" "}
                      <Link href="/delivery-returns" className="font-semibold text-royal underline decoration-2 underline-offset-2 hover:text-navy">
                        Read more
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="mt-7 flex items-start gap-3 border-2 border-navy bg-yellow p-4 text-navy">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p className="text-sm leading-relaxed">
                  {USE_MOCK ? (
                    <>
                      <strong className="font-semibold">This is a demo store.</strong> Orders are
                      not shipped and online payments are simulated. eSewa and Khalti are never
                      actually charged, and this site will never ask for your wallet PIN or OTP.
                    </>
                  ) : (
                    <>
                      <strong className="font-semibold">Secure checkout.</strong> Online payments
                      are completed on eSewa or Khalti&apos;s own secure page and verified by the
                      store before your order is confirmed. This site will never ask for your
                      wallet PIN or OTP.
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>

          {related.length > 0 ? (
            <section className="mt-16 border-t-2 border-navy/10 pt-10" aria-labelledby="related-products">
              <div data-reveal className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="eyebrow text-royal">
                    <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                    Complete the kit
                  </p>
                  <h2 id="related-products" className="display mt-3 text-[clamp(2rem,4.8vw,3.6rem)] text-navy">
                    More from the{" "}
                    <span className="serif-accent font-normal text-royal">collection.</span>
                  </h2>
                </div>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-1.5 self-start font-condensed text-sm font-extrabold uppercase tracking-[0.14em] text-royal transition-colors hover:text-navy sm:self-auto"
                >
                  Shop all products
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <ul className="mt-7 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 lg:grid-cols-3">
                {related.map((item) => (
                  <li key={item.id}>
                    <ProductCard product={item} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </section>
    </>
  );
}
