"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Menu, PackageSearch, ShoppingBag, X } from "lucide-react";
import { Wordmark } from "@/components/Wordmark";
import { InstagramIcon } from "@/components/icons";
import { useCart } from "@/lib/cart/cart-context";
import { cn } from "@/lib/format";

const PRIMARY_NAV = [
  { href: "/", label: "Home" },
  { href: "/club", label: "Club" },
  { href: "/squad", label: "Squad" },
  { href: "/fixtures", label: "Fixtures" },
  { href: "/news", label: "News" },
  { href: "/shop", label: "Shop" },
];

const SECONDARY_NAV = [
  { href: "/track-order", label: "Track order" },
  { href: "/contact", label: "Contact" },
  { href: "/delivery-returns", label: "Delivery & Returns" },
  { href: "/privacy", label: "Privacy" },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const { count, hydrated } = useCart();
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const displayCount = hydrated ? count : 0;

  useEffect(() => {
    if (!open) return;

    closeButtonRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        requestAnimationFrame(() => menuButtonRef.current?.focus());
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const closeAndRestoreFocus = () => {
    setOpen(false);
    requestAnimationFrame(() => menuButtonRef.current?.focus());
  };

  const handleMobileLink = () => {
    setOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-white/10 bg-navy/95 text-white backdrop-blur supports-[backdrop-filter]:bg-navy/90">
        <div className="shell flex h-[68px] items-center justify-between gap-3">
          <Wordmark compact />

          <nav aria-label="Primary" className="hidden items-center lg:flex">
            {PRIMARY_NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group/nav relative px-3 py-2 font-condensed text-[0.95rem] font-bold uppercase tracking-[0.11em] transition-colors duration-300 xl:px-3.5",
                    active ? "text-yellow" : "text-white/75 hover:text-white",
                  )}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute bottom-0 left-2 right-2 h-[3px] origin-left bg-yellow transition-transform duration-300 ease-out",
                      active ? "scale-x-100" : "scale-x-0 group-hover/nav:scale-x-100",
                    )}
                  />
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/track-order"
              className="hidden h-11 items-center gap-2 px-2.5 font-condensed text-[0.85rem] font-bold uppercase tracking-[0.12em] text-white/75 transition-colors hover:text-yellow xl:inline-flex"
            >
              <PackageSearch className="h-4 w-4" aria-hidden="true" />
              Track order
            </Link>

            <Link
              href="/cart"
              aria-label={`Open bag, ${displayCount} ${displayCount === 1 ? "item" : "items"}`}
              className="inline-flex h-11 items-center gap-2 bg-yellow px-3 font-condensed text-[0.9rem] font-extrabold uppercase tracking-[0.1em] text-navy transition-colors hover:bg-white"
            >
              <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
              <span className="hidden sm:inline">Bag</span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-navy px-1 text-[0.72rem] font-bold leading-none text-yellow max-[359px]:hidden">
                {displayCount}
              </span>
            </Link>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              aria-expanded={open}
              aria-controls="mobile-menu"
              className="inline-flex h-11 w-11 items-center justify-center border-2 border-white/20 text-white transition-colors hover:border-yellow hover:text-yellow lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {open ? (
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className="fixed inset-0 z-[80] flex flex-col overflow-y-auto bg-navy text-white lg:hidden"
        >
          <div className="diag-lines pointer-events-none absolute right-0 top-0 h-full w-24 text-white/[0.07]" aria-hidden="true" />
          <div className="shell relative flex h-[68px] shrink-0 items-center justify-between border-b border-white/10">
            <Wordmark />
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeAndRestoreFocus}
              aria-label="Close menu"
              className="inline-flex h-11 w-11 items-center justify-center border-2 border-white/20 text-white transition-colors hover:border-yellow hover:text-yellow"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="shell relative flex flex-1 flex-col py-6">
            <nav aria-label="Mobile primary">
              <ul className="divide-y divide-white/10 border-y border-white/10">
                {PRIMARY_NAV.map((item, index) => {
                  const active = isActive(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={handleMobileLink}
                        aria-current={active ? "page" : undefined}
                        className="group flex items-center justify-between gap-4 py-3.5"
                      >
                        <span className="flex items-baseline gap-4">
                          <span className="font-condensed text-xs font-semibold tracking-[0.2em] text-yellow/80">
                            0{index + 1}
                          </span>
                          <span
                            className={cn(
                              "display text-[2rem] transition-colors sm:text-[2.4rem]",
                              active ? "text-yellow" : "text-white group-hover:text-yellow",
                            )}
                          >
                            {item.label}
                          </span>
                        </span>
                        <ChevronRight
                          className="h-5 w-5 shrink-0 text-white/35 transition-transform group-hover:translate-x-1 group-hover:text-yellow"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-3">
              {SECONDARY_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={handleMobileLink}
                  className="font-condensed text-sm font-semibold uppercase tracking-[0.12em] text-white/70 transition-colors hover:text-yellow"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="mt-auto pt-8">
              <Link href="/shop" onClick={handleMobileLink} className="btn btn-yellow w-full">
                Shop the collection
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="https://www.instagram.com/dhangadhifc/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 font-condensed text-sm font-semibold uppercase tracking-[0.14em] text-white/65 transition-colors hover:text-yellow"
              >
                <InstagramIcon className="h-4 w-4" />
                @dhangadhifc
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
