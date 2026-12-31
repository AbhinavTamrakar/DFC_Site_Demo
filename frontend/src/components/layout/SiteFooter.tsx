"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";
import { Wordmark } from "@/components/Wordmark";
import {
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
  XIcon,
  YouTubeIcon,
} from "@/components/icons";
import { useBranding } from "@/lib/branding/branding-context";
import { USE_MOCK } from "@/lib/services";
import type { SiteSocialPlatform } from "@/lib/types";

const CLUB_LINKS = [
  { href: "/club", label: "Our story" },
  { href: "/squad", label: "2027 squad" },
  { href: "/fixtures", label: "Fixtures & results" },
  { href: "/news", label: "News" },
];

const STORE_LINKS = [
  { href: "/shop", label: "Shop all" },
  { href: "/cart", label: "Your bag" },
  { href: "/track-order", label: "Track order" },
  { href: "/delivery-returns", label: "Delivery & Returns" },
];

const CONNECT_LINKS = [
  { href: "/contact", label: "Contact" },
  { href: "/contact?topic=partnership", label: "Become a partner" },
  { href: "/privacy", label: "Privacy" },
];

const SOCIAL_PLATFORMS: Array<{
  key: SiteSocialPlatform;
  label: string;
  Icon: typeof InstagramIcon;
}> = [
  { key: "facebook", label: "Facebook", Icon: FacebookIcon },
  { key: "instagram", label: "Instagram", Icon: InstagramIcon },
  { key: "twitter", label: "X (Twitter)", Icon: XIcon },
  { key: "youtube", label: "YouTube", Icon: YouTubeIcon },
  { key: "tiktok", label: "TikTok", Icon: TikTokIcon },
];

function safeSocialUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function SiteFooter() {
  const { socialLinks } = useBranding();
  const visibleSocials = SOCIAL_PLATFORMS.flatMap(({ key, label, Icon }) => {
    const href = safeSocialUrl(socialLinks[key] ?? "");
    return href ? [{ key, label, href, Icon }] : [];
  });

  return (
    <footer className="relative overflow-hidden bg-navy text-white">
      <div className="diag-lines diag-flow pointer-events-none absolute right-0 top-0 h-72 w-1/3 text-white/[0.05]" aria-hidden="true" />
      <div className="shell relative pt-14 sm:pt-16 lg:pt-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div data-reveal className="lg:col-span-5">
            <Wordmark />
            <p className="mt-5 max-w-sm text-[0.98rem] leading-relaxed text-white/65">
              The yellow-and-blue club of Dhangadhi and Sudurpashchim Province. Two-time Nepal
              Super League runners-up, building towards NFL 2027.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {visibleSocials.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2" aria-label="Social media">
                  {visibleSocials.map(({ key, label, href, Icon }) => (
                    <a
                      key={key}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Dhangadhi FC on ${label}`}
                      title={label}
                      className="inline-flex h-11 w-11 items-center justify-center border-2 border-white/20 text-white transition-colors hover:border-yellow hover:text-yellow"
                    >
                      <Icon className="h-5 w-5" />
                    </a>
                  ))}
                </div>
              ) : null}
              <Link href="/contact?topic=partnership" className="btn btn-yellow min-h-11 px-4 text-sm">
                Become a partner
              </Link>
            </div>
            <p className="mt-5 flex items-start gap-2 text-sm text-white/55">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-yellow" aria-hidden="true" />
              Dhangadhi, Sudurpashchim Province, Nepal
            </p>
          </div>

          <div data-reveal data-reveal-delay="1" className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <FooterColumn title="Club" links={CLUB_LINKS} />
            <FooterColumn title="Store" links={STORE_LINKS} />
            <FooterColumn title="Connect" links={CONNECT_LINKS} />
          </div>
        </div>

        <div data-reveal className="mt-12 grid gap-5 border-t border-white/10 py-7 text-sm text-white/55 md:grid-cols-3">
          <div>
            <p className="font-condensed text-xs font-bold uppercase tracking-[0.18em] text-yellow">
              Delivery
            </p>
            <p className="mt-1.5 leading-relaxed">
              Free inside Kathmandu Valley. Rs 200 for the rest of Nepal
              {USE_MOCK ? " (demo)" : ""}.
            </p>
          </div>
          <div>
            <p className="font-condensed text-xs font-bold uppercase tracking-[0.18em] text-yellow">
              Payment
            </p>
            <p className="mt-1.5 leading-relaxed">
              eSewa · Khalti · Cash on Delivery.{" "}
              {USE_MOCK
                ? "Online payments are demo only."
                : "Online payments are verified by the provider."}
            </p>
          </div>
          <div>
            <p className="font-condensed text-xs font-bold uppercase tracking-[0.18em] text-yellow">
              Please note
            </p>
            <p className="mt-1.5 leading-relaxed">
              {USE_MOCK
                ? "Frontend demo. No real orders, payments or deliveries are processed."
                : "Store orders are managed by Dhangadhi FC."}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-white/10 py-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Dhangadhi FC.{" "}
            {USE_MOCK ? "Demo storefront." : "Club storefront."}
          </p>
          <p className="font-condensed text-[0.72rem] font-semibold uppercase tracking-[0.16em]">
            Built for the Far-West · Nepal
          </p>
        </div>
      </div>

      <p
        aria-hidden="true"
        className="display pointer-events-none mt-2 select-none whitespace-nowrap text-center text-[clamp(3.6rem,13.2vw,13rem)] leading-[0.78] text-white/[0.055]"
      >
        DHANGADHI FC
      </p>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: Array<{ href: string; label: string }>;
}) {
  return (
    <div>
      <p className="font-condensed text-xs font-bold uppercase tracking-[0.2em] text-yellow">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="text-[0.95rem] text-white/70 transition-colors hover:text-yellow"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
