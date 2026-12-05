"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Brand from "@/components/Brand";
import Bi from "@/components/Bi";
import SiteMenu from "@/components/SiteMenu";
import { LoginForm } from "@/components/FakeLogin";

// Visitor log-in is shown but does not work in this build (no accounts, no database).
export default function LoginPage() {
  return (
    <main className="site-shell">
      <header className="site-nav wrap"><Brand /><SiteMenu /></header>
      <section className="page-main wrap">
        <Link className="back-link" href="/"><ArrowLeft size={14} /> <Bi bn="ম্যাপে ফিরুন" en="Back to the map" /></Link>
        <LoginForm />
      </section>
    </main>
  );
}
