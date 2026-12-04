// Static export for Cloudflare Pages (out/). No server, no image optimiser, clean folder URLs.
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,   // no source in production (security/harden.mjs also deletes any *.map)
};
export default nextConfig;
