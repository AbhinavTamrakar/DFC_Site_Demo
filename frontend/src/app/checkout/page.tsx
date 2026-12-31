import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { CheckoutForm } from "@/components/shop/CheckoutForm";
import { USE_MOCK } from "@/lib/services";

export const metadata: Metadata = {
  title: "Checkout",
  description:
    "Guest checkout for the Dhangadhi FC store. Pay with eSewa, Khalti or Cash on Delivery — we never ask for a wallet PIN or OTP on this site.",
};

export default function CheckoutPage() {
  return (
    <>
      <PageHero
        eyebrow={USE_MOCK ? "Club store · Demo checkout" : "Club store · Checkout"}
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
        description={
          USE_MOCK
            ? "Guest checkout in three short steps. Online payments are demo only: no real money is charged and we never ask for a wallet PIN, OTP or card details."
            : "Guest checkout in three short steps. Online payments are completed on eSewa or Khalti's secure page — we never ask for a wallet PIN, OTP or card details here."
        }
        watermark="CHECKOUT"
      />
      <section className="bg-white">
        <CheckoutForm />
      </section>
    </>
  );
}
