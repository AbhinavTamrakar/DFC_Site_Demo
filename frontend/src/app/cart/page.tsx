import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { CartView } from "@/components/shop/CartView";
import { USE_MOCK } from "@/lib/services";

export const metadata: Metadata = {
  title: "Your Bag",
  description: "Review the items in your Dhangadhi FC store bag before checkout.",
};

export default function CartPage() {
  return (
    <>
      <PageHero
        eyebrow={USE_MOCK ? "Club store · Demo" : "Club store"}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: "Your bag" },
        ]}
        title={
          <>
            Your <span className="text-yellow">bag.</span>
          </>
        }
        description="Check your sizes and quantities, then continue to guest checkout. Prices and stock are re-checked by the store service before you pay."
        watermark="BAG"
      />
      <section className="bg-white">
        <CartView />
      </section>
    </>
  );
}
