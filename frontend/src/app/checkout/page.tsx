import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { CheckoutForm } from "@/components/shop/CheckoutForm";

export const metadata: Metadata = {
  title: "Checkout",
  description:
    "Guest checkout for the Dhangadhi FC demo store. Online payments are demo only — no real money is charged and no PIN or OTP is ever requested.",
};

export default function CheckoutPage() {
  return (
    <>
      <PageHero
        eyebrow="Club store · Demo checkout"
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: "Your bag", href: "/cart" },
          { label: "Checkout" },
        ]}
        title={
          <>
            Almost <span className="text-yellow">yours.</span>
          </>
        }
        description="Guest checkout in three short steps. Online payments are demo only: no real money is charged and we never ask for a wallet PIN, OTP or card details."
        watermark="CHECKOUT"
      />
      <section className="bg-white">
        <CheckoutForm />
      </section>
    </>
  );
}
