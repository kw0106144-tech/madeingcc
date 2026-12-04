import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "قاعة العرض · صنع في الخليج",
  description: "منصة صنع في الخليج: قاعة عرض تفاعلية ثلاثية الأبعاد مع زايد عند طاولة الخليج. Made in GCC: an interactive 3D presentation room with Zayed at the GCC table.",
  robots: { index: false, follow: false },
  icons: { icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23140d08'/%3E%3Cpath d='M32 10l18 10v24L32 54 14 44V20z' fill='none' stroke='%23d9a35e' stroke-width='4'/%3E%3Ccircle cx='32' cy='32' r='6' fill='%23d9a35e'/%3E%3C/svg%3E" },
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
