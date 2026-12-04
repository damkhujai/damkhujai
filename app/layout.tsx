import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DAMKHUJ AI — Bhai, Last koto rakhben?",
  description: "Bhai, Last koto rakhben? Find better prices with DAMKHUJ AI — compare products, prices and real-world evidence in Bangladesh."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
