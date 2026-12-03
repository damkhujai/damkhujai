import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DAMKHUJ AI — Find the best value",
  description: "Search smarter. Compare prices, reviews and real-world evidence to find the best value in Bangladesh."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
