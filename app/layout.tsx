import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title:"DAMKHUJ AI — Bhai, Last koto rakhben?", description:"Find better prices in Bangladesh. Compare products, sellers, public evidence and shop locations with DAMKHUJ AI." };
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}