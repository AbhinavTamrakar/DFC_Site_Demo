import Image from "next/image";
import Link from "next/link";
import { SHOP_CATEGORY_LABELS } from "@/lib/catalog";
import { formatNpr } from "@/lib/format";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
  className?: string;
  /** Use a tighter type scale inside narrow (two-column mobile) grids. */
  dense?: boolean;
}

export function ProductCard({ product, className, dense = false }: ProductCardProps) {
  const soldOut = product.stock <= 0;
  const sizeLabel = product.sizes.length > 1 ? "S–XXL" : "One size";

  return (
    <Link
      data-reveal
      href={`/shop/${product.slug}`}
      className={`group flex h-full flex-col ${className ?? ""}`}
      aria-label={`${product.name}, ${formatNpr(product.price)}${soldOut ? ", sold out" : ""}`}
    >
      <div className="sheen relative aspect-[4/5] overflow-hidden border-2 border-navy/10 bg-white transition-all duration-300 ease-out group-hover:-translate-y-1 group-hover:border-navy group-hover:shadow-[8px_8px_0_0_#FED406]">
        <Image
          src={product.imageUrl}
          alt={product.imageAlt}
          fill
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 50vw"
          className="object-contain p-2.5 transition-transform duration-700 ease-out group-hover:-rotate-2 group-hover:scale-[1.09] sm:p-5"
        />
        {soldOut ? (
          <span className="absolute left-2 top-2 bg-navy px-2 py-1 font-condensed text-[0.66rem] font-extrabold uppercase tracking-[0.14em] text-yellow">
            Sold out
          </span>
        ) : product.badge ? (
          <span className="absolute left-2 top-2 bg-yellow px-2 py-1 font-condensed text-[0.66rem] font-extrabold uppercase tracking-[0.14em] text-navy">
            {product.badge}
          </span>
        ) : null}
        <span className="absolute bottom-0 right-0 bg-navy px-2.5 py-1 font-condensed text-[0.64rem] font-bold uppercase tracking-[0.14em] text-yellow">
          {SHOP_CATEGORY_LABELS[product.category]}
        </span>
      </div>

      <div className="mt-2.5 flex flex-1 flex-col sm:mt-3.5">
        <h3
          className={`display leading-none text-navy transition-colors group-hover:text-royal ${
            dense ? "text-[1.05rem] sm:text-[1.3rem]" : "text-[1.2rem] sm:text-[1.4rem]"
          }`}
        >
          {product.name}
        </h3>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="font-condensed text-[1.05rem] font-extrabold tracking-wide text-navy sm:text-xl">
            {formatNpr(product.price)}
          </p>
          <span className="font-condensed text-[0.64rem] font-semibold uppercase tracking-[0.12em] text-navy/45 sm:text-[0.7rem]">
            {sizeLabel}
          </span>
        </div>
      </div>
    </Link>
  );
}
