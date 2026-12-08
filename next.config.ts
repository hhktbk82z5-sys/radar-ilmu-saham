import type { NextConfig } from "next";

// STATIC_EXPORT=1 → laman statik (out/) untuk dipasang sebagai app di mana-mana hos
// (GitHub Pages, Netlify, Cloudflare Pages). Tanpanya → mod penuh dengan API langsung (Vercel).
const isStatic = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  ...(isStatic ? { output: "export" as const, images: { unoptimized: true } } : {}),
};

export default nextConfig;
