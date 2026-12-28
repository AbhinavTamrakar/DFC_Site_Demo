import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    // Demo assets are local SVGs and compressed PNG/JPG files served as-is.
    unoptimized: true,
  },
};

export default nextConfig;
