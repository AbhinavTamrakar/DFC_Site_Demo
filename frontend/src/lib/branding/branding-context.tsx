"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api } from "@/lib/services";
import type { SiteBranding } from "@/lib/types";

export const DEFAULT_BRAND_LOGO = "/images/crest.png";

interface BrandingContextValue {
  logoUrl: string;
  faviconUrl: string;
  refresh: () => Promise<void>;
}

const FALLBACK_BRANDING: BrandingContextValue = {
  logoUrl: DEFAULT_BRAND_LOGO,
  faviconUrl: DEFAULT_BRAND_LOGO,
  refresh: async () => {},
};

const BrandingContext = createContext<BrandingContextValue>(FALLBACK_BRANDING);

function resolveAsset(url: string | null | undefined, fallback: string): string {
  if (typeof url !== "string") return fallback;
  const trimmed = url.trim();
  return trimmed === "" ? fallback : trimmed;
}

function versionedUrl(url: string, version: string | null): string {
  if (!version) return url;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}v=${encodeURIComponent(version)}`;
}

function setIconLinks(rel: "icon" | "apple-touch-icon", href: string, type: string | null): void {
  const selector =
    rel === "icon" ? 'link[rel="icon"], link[rel="shortcut icon"]' : 'link[rel="apple-touch-icon"]';
  let links = Array.from(document.head.querySelectorAll<HTMLLinkElement>(selector));

  if (links.length === 0) {
    const link = document.createElement("link");
    link.rel = rel;
    document.head.appendChild(link);
    links = [link];
  }

  for (const link of links) {
    link.href = href;
    if (type) {
      link.type = type;
    } else {
      link.removeAttribute("type");
    }
  }
}

/**
 * Loads the public logo/favicon saved from Admin → Site Settings and keeps the
 * document favicon in sync. Falls back to the bundled crest when unavailable.
 */
export function BrandingProvider({ children }: { children: ReactNode }) {
  const [branding, setBranding] = useState<SiteBranding | null>(null);

  const refresh = useCallback(async () => {
    try {
      const next = await api.branding.get();
      setBranding(next);
    } catch {
      // Keep the current branding (or the bundled crest fallback) on failure.
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    api.branding
      .get()
      .then((next) => {
        if (!cancelled) setBranding(next);
      })
      .catch(() => {
        // Keep the bundled crest fallback when the public branding endpoint fails.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const logoUrl = resolveAsset(branding?.logoUrl, DEFAULT_BRAND_LOGO);
  const faviconUrl = resolveAsset(branding?.faviconUrl, DEFAULT_BRAND_LOGO);
  const version = branding?.updatedAt ?? null;

  useEffect(() => {
    const href = versionedUrl(faviconUrl, version);
    const isDefault = faviconUrl === DEFAULT_BRAND_LOGO;
    setIconLinks("icon", href, isDefault ? "image/png" : null);
    setIconLinks("apple-touch-icon", href, null);
  }, [faviconUrl, version]);

  const value = useMemo<BrandingContextValue>(
    () => ({ logoUrl, faviconUrl, refresh }),
    [logoUrl, faviconUrl, refresh],
  );

  return <BrandingContext.Provider value={value}>{children}</BrandingContext.Provider>;
}

export function useBranding(): BrandingContextValue {
  return useContext(BrandingContext);
}
