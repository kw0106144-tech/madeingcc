import type { Metadata, Viewport } from "next";
import "./globals.css";

// The SEO head of the homepage (title, description, robots, canonical, hreflang, Open Graph, Twitter, JSON-LD) is NOT set here: it
// comes from the central registry seo/meta.mjs and is written into out/index.html and /en/index.html by seo/build.mjs
// (scripts/build-site.sh), so the Arabic and English pages each get their own. Only what both share stays here.
export const metadata: Metadata = {
  metadataBase: new URL("https://www.madeingcc.org"),
  icons: { icon: [{ url: "/brand/icon-32.png", sizes: "32x32", type: "image/png" }, { url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/brand/icon-180.png" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#140d08" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
