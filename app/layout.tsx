import type { Metadata, Viewport } from "next";
import { DM_Sans, Hind_Siliguri, Manrope, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-dm", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-manrope", display: "swap" });
// Bangla glyphs. DM Sans / Manrope have none, so this is used for every Bangla string.
const notoBengali = Noto_Sans_Bengali({ subsets: ["bengali", "latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-bn", display: "swap" });

const hind = Hind_Siliguri({ subsets: ["bengali", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-hind", display: "swap" });

const description = "দেশি ম্যাপ — স্ট্রিট ফুড, থ্রিফটিং শপ আর আশপাশের সবকিছু এক ম্যাপে। Street food, thrifting shops and everyday places across Bangladesh on one map.";

export const metadata: Metadata = {
  title: { default: "DESHI MAP — ভাই, আশেপাশে কোথাও আছে নাকি?", template: "%s · DESHI MAP" },
  description,
  openGraph: { title: "DESHI MAP — ভাই, আশেপাশে কোথাও আছে নাকি?", description, type: "website", locale: "bn_BD" },
  robots: { index: true, follow: true }
};

export const viewport: Viewport = { themeColor: "#080d0b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${dmSans.variable} ${manrope.variable} ${notoBengali.variable} ${hind.variable}`}>
      <body>{children}</body>
    </html>
  );
}
