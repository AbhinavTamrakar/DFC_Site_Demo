import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Handshake,
  Info,
  PackageSearch,
  ShieldCheck,
  Store,
} from "lucide-react";
import { BrushStripes } from "@/components/BrushStripes";
import { ContactForm } from "@/components/ContactForm";
import { InstagramIcon } from "@/components/icons";
import { PageHero } from "@/components/PageHero";
import type { ContactTopic } from "@/lib/types";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact Dhangadhi FC — general enquiries, partnership conversations and demo store support. Find the club on Instagram at @dhangadhifc.",
};

interface ContactPageProps {
  searchParams: Promise<{ topic?: string | string[] }>;
}

function resolveTopic(value: string | string[] | undefined): ContactTopic {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === "partnership" || raw === "store" || raw === "general") return raw;
  return "general";
}

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const params = await searchParams;
  const initialTopic = resolveTopic(params.topic);

  return (
    <>
      <PageHero
        eyebrow="Contact"
        crumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]}
        title={
          <>
            Talk to the <span className="text-yellow">club.</span>
          </>
        }
        description="General questions, partnership ideas or help with the demo store — send a message and it will reach the right desk."
        watermark="CONTACT"
      />

      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="shell grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Channels */}
          <div className="space-y-5 lg:col-span-5">
            <div data-reveal>
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                Ways to reach us
              </p>
              <h2 className="display mt-3 text-[clamp(2.1rem,4.8vw,3.4rem)] text-navy">
                The right <span className="serif-accent font-normal text-royal">desk.</span>
              </h2>
            </div>

            <article data-reveal className="relative overflow-hidden border-2 border-navy bg-navy p-5 text-white sm:p-6">
              <BrushStripes className="pointer-events-none absolute -bottom-5 right-4 h-28 w-16 rotate-[8deg] text-yellow/80" />
              <div className="relative">
                <span
                  className="flex h-11 w-11 items-center justify-center bg-yellow text-navy"
                  aria-hidden="true"
                >
                  <InstagramIcon className="h-5 w-5" />
                </span>
                <h3 className="display mt-5 text-[1.8rem] leading-none text-white">Instagram</h3>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/65">
                  The club&apos;s official social channel. Follow{" "}
                  <strong className="font-semibold text-white">@dhangadhifc</strong> for
                  announcements, squad updates and matchday posts.
                </p>
                <a
                  href="https://www.instagram.com/dhangadhifc/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-yellow mt-5"
                >
                  <InstagramIcon className="h-4 w-4" />
                  Open @dhangadhifc
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </article>

            <article data-reveal className="border-2 border-navy/10 bg-white p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <span
                  className="flex h-11 w-11 items-center justify-center bg-yellow text-navy"
                  aria-hidden="true"
                >
                  <Handshake className="h-5 w-5" />
                </span>
                <span className="border border-navy/20 px-2.5 py-1 font-condensed text-[0.66rem] font-extrabold uppercase tracking-[0.14em] text-royal">
                  Sponsor roster open
                </span>
              </div>
              <h3 className="display mt-5 text-[1.8rem] leading-none text-navy">
                Partnerships &amp; sponsorship
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-navy/65">
                No sponsor partners have been announced for the 2027 campaign yet. If your brand
                wants to back Far-West football, start the conversation — choose the partnership
                topic in the form.
              </p>
              <Link
                href="/contact?topic=partnership#contact-form"
                className="mt-4 inline-flex items-center gap-1.5 font-condensed text-sm font-extrabold uppercase tracking-[0.13em] text-royal transition-colors hover:text-navy"
              >
                Start a partnership enquiry
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>

            <article data-reveal className="border-2 border-navy/10 bg-white p-5 sm:p-6">
              <span
                className="flex h-11 w-11 items-center justify-center bg-yellow text-navy"
                aria-hidden="true"
              >
                <Store className="h-5 w-5" />
              </span>
              <h3 className="display mt-5 text-[1.8rem] leading-none text-navy">
                Store &amp; demo orders
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-navy/65">
                This store is a frontend demo, so no real orders are shipped. For questions about
                a demo order, tracking stages or the sample returns policy, check these pages
                first.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/track-order" className="btn btn-outline-dark min-h-10 px-4 text-sm">
                  <PackageSearch className="h-4 w-4" aria-hidden="true" />
                  Track order
                </Link>
                <Link href="/delivery-returns" className="btn btn-outline-dark min-h-10 px-4 text-sm">
                  Delivery &amp; returns
                </Link>
              </div>
            </article>

            <div data-reveal className="flex items-start gap-3 border-2 border-dashed border-navy/20 bg-white p-4 text-sm leading-relaxed text-navy/60">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
              <p>
                This demo only lists the club&apos;s official Instagram channel. No phone number,
                postal address or email address has been invented for the club.
              </p>
            </div>
          </div>

          {/* Form */}
          <div id="contact-form" className="scroll-mt-28 lg:col-span-7">
            <div data-reveal className="mb-5">
              <p className="eyebrow text-royal">
                <span aria-hidden="true" className="h-0.5 w-8 bg-royal" />
                Send a message
              </p>
              <h2 className="display mt-3 text-[clamp(2.1rem,4.8vw,3.4rem)] text-navy">
                How can we <span className="serif-accent font-normal text-royal">help?</span>
              </h2>
            </div>
            <ContactForm key={initialTopic} initialTopic={initialTopic} />
            <p data-reveal className="mt-5 flex items-start gap-2.5 text-xs leading-relaxed text-navy/50">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
              We only use the details you share to respond to your enquiry. Never include wallet
              PINs, OTPs, passwords or card details in a message — the club will never ask for
              them.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
