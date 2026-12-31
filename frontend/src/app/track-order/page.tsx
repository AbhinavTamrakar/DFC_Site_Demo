import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { TrackOrderView } from "@/components/shop/TrackOrderView";
import { USE_MOCK } from "@/lib/services";

export const metadata: Metadata = {
  title: "Track Order",
  description:
    "Track a Dhangadhi FC store order with your order number and phone number.",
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
        eyebrow={USE_MOCK ? "Club store · Demo" : "Club store"}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Track order" },
        ]}
        title={
          <>
            Track your <span className="text-yellow">order.</span>
          </>
        }
        description={
          USE_MOCK
            ? "See where a demo order has got to. Enter your order number and the phone number used at checkout — or open the order you just placed."
            : "See your order status and payment confirmation. Enter your order number and the phone number used at checkout — or open the order you just placed."
        }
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
