import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { TrackOrderView } from "@/components/shop/TrackOrderView";

export const metadata: Metadata = {
  title: "Track Order",
  description:
    "Track a Dhangadhi FC demo store order with your order number and phone number. Demo orders only.",
};

interface TrackOrderPageProps {
  searchParams: Promise<{ order?: string | string[]; placed?: string | string[] }>;
}

export default async function TrackOrderPage({ searchParams }: TrackOrderPageProps) {
  const params = await searchParams;
  const rawOrder = Array.isArray(params.order) ? params.order[0] : params.order;
  const rawPlaced = Array.isArray(params.placed) ? params.placed[0] : params.placed;
  const initialOrder = rawOrder?.trim().slice(0, 40) ?? "";
  const justPlaced = rawPlaced === "1";

  return (
    <>
      <PageHero
        eyebrow="Club store · Demo"
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Track order" },
        ]}
        title={
          <>
            Track your <span className="text-yellow">order.</span>
          </>
        }
        description="See where a demo order has got to. Enter your order number and the phone number used at checkout — or open the order you just placed."
        watermark="TRACK"
      />
      <section className="bg-white">
        <TrackOrderView
          key={`${initialOrder}-${justPlaced ? "placed" : "track"}`}
          initialOrder={initialOrder}
          justPlaced={justPlaced}
        />
      </section>
    </>
  );
}
