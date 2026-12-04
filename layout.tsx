import type { Metadata, Viewport } from "next";
import { DM_Sans, Manrope } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-dm", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-manrope", display: "swap" });

const description = "Find better prices in Bangladesh. Compare products, sellers, public evidence and shop locations with DAMKHUJ AI.";

export const metadata: Metadata = {
  title: { default: "DAMKHUJ AI — Bhai, Last koto rakhben?", template: "%s · DAMKHUJ AI" },
  description,
  openGraph: { title: "DAMKHUJ AI — Bhai, Last koto rakhben?", description, type: "website", locale: "en_BD" },
  robots: { index: true, follow: true }
};

export const viewport: Viewport = { themeColor: "#080d0b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${dmSans.variable} ${manrope.variable}`}>
      <body>{children}</body>
    </html>
  );
}
