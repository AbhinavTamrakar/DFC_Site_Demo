"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ScrollProgress } from "@/components/ScrollProgress";
import { ScrollReveal } from "@/components/ScrollReveal";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { MatchdayPopup } from "@/components/matchday/MatchdayPopup";
import { PublicAnalytics } from "@/components/PublicAnalytics";

export function PublicChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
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
      <PublicAnalytics />
    </>
  );
}
