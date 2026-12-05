"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Brand from "@/components/Brand";
import Bi from "@/components/Bi";
import SiteMenu from "@/components/SiteMenu";
import PageBody from "@/components/PageBody";
import { useSite } from "@/lib/store";

export default function CustomPage() {
  const { slug } = useParams<{ slug: string }>();
  const { pages } = useSite();
  const page = pages.find((p) => p.slug === slug && p.published);
  return (
    <main className="site-shell">
      <header className="site-nav wrap"><Brand /><SiteMenu /></header>
      <section className="page-main wrap">
        <Link className="back-link" href="/"><ArrowLeft size={14} /> <Bi bn="ম্যাপে ফিরুন" en="Back to the map" /></Link>
        {page ? (
          <article className="detail-panel" style={{ marginTop: 14 }}>
            <h1 className="detail-title">{page.title}</h1>
            <PageBody body={page.body} />
          </article>
        ) : (
          <div className="detail-panel" style={{ marginTop: 14 }}>
            <h1 className="detail-title"><Bi bn="পেজটি পাওয়া যায়নি" en="Page not found" /></h1>
            <p className="detail-muted">This page does not exist or has not been published.</p>
          </div>
        )}
      </section>
    </main>
  );
}
