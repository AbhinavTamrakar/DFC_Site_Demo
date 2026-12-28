import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "@fontsource/anton/400.css";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/barlow-condensed/500.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow/700.css";
import "./globals.css";

import { ScrollProgress } from "@/components/ScrollProgress";
import { ScrollReveal } from "@/components/ScrollReveal";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { MatchdayPopup } from "@/components/matchday/MatchdayPopup";
import { CartProvider } from "@/lib/cart/cart-context";

export const metadata: Metadata = {
  title: {
    default: "Dhangadhi FC — The Far-West's own club",
    template: "%s | Dhangadhi FC",
  },
  description:
    "Dhangadhi FC: Nepal Super League runners-up in 2021 and 2023, third in 2025, and preparing for the Nepal Football League 2027. Explore the club, squad, fixtures and the demo club store.",
  applicationName: "Dhangadhi FC",
  icons: {
    icon: [{ url: "/images/crest.png", type: "image/png" }],
    apple: [{ url: "/images/crest.png" }],
  },
  openGraph: {
    title: "Dhangadhi FC — The Far-West's own club",
    description:
      "Yellow and blue from Dhangadhi, Sudurpashchim Province. Club stories, the 2027 squad, fixtures and the demo club store.",
    siteName: "Dhangadhi FC",
    locale: "en_US",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#07112B",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="min-h-screen bg-white font-sans text-navy antialiased">
        <CartProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-yellow focus:px-4 focus:py-3 focus:font-condensed focus:text-base focus:font-bold focus:uppercase focus:tracking-wider focus:text-navy"
          >
            Skip to content
          </a>
          <AnnouncementBar />
          <SiteHeader />
          <ScrollProgress />
          <main id="main-content" className="min-h-[60vh]">
            {children}
          </main>
          <SiteFooter />
          <ScrollReveal />
          <MatchdayPopup />
        </CartProvider>
      </body>
    </html>
  );
}
