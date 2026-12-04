import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.madeingcc.org"),
  title: "منصة صنع في الخليج · قاعة العرض · Made in GCC",
  description: "منصة صنع في الخليج: قاعة عرض تفاعلية ثلاثية الأبعاد مع زايد عند طاولة الخليج، ومنصاتها الوطنية الست. Made in GCC: an interactive 3D presentation room with Zayed at the GCC table and its national platforms.",
  robots: { index: false, follow: false },
  icons: { icon: [{ url: "/brand/icon-32.png", sizes: "32x32", type: "image/png" }, { url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/brand/icon-180.png" },
  openGraph: { type: "website", url: "/", siteName: "Made in GCC · صنع في الخليج", title: "منصة صنع في الخليج · Made in GCC", description: "زايد يستقبلكم عند طاولة الخليج: ست دول ومنصاتها الوطنية وفرصها. Zayed welcomes you at the GCC table.", images: [{ url: "/brand/og.jpg", width: 1200, height: 630, alt: "Made in GCC · صنع في الخليج" }] },
  twitter: { card: "summary_large_image", images: ["/brand/og.jpg"] },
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
