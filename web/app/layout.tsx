import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import "./globals.css";
import { BasketBar } from "@/components/basket";

// Pages may keep working for up to a minute after they're sent (background website syncs).
export const maxDuration = 60;

export const metadata: Metadata = {
  title: { default: "Asili — natural products from independent makers near you", template: "%s · Asili" },
  description: "Find natural products from local makers in Kenya. Search by product or by what's bothering you.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  appleWebApp: { capable: true, title: "Asili", statusBarStyle: "default" },
  // Test site: not indexed by search engines until launch.
  robots: { index: false, follow: false },
};

// Fonts are downloaded when the site is built and served from Asili's own address, so visitors'
// phones never contact a font service (nothing about them goes to a third party).
const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-display", display: "swap" });
const body = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body", display: "swap" });

export const viewport: Viewport = {
  themeColor: "#1E5B3F",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        {children}
        <BasketBar />
      </body>
    </html>
  );
}
