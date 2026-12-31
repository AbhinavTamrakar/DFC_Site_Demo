"use client";

import { useBranding } from "@/lib/branding/branding-context";

interface BrandLogoProps {
  alt: string;
  className?: string;
}

/** Displays the admin-uploaded club logo, falling back to the bundled crest. */
export function BrandLogo({ alt, className }: BrandLogoProps) {
  const { logoUrl } = useBranding();

  return (
    // Uploaded logos may be SVG or hosted on the backend origin, so use a plain img.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logoUrl} alt={alt} className={className} />
  );
}
