"use client";

import { Search } from "lucide-react";
import Bi from "@/components/Bi";
import { DEMO_PRODUCT } from "@/lib/fake";

/** A fake product search under the map. The demo button shows the four Fuchka (৳40, Dhaka) shops on the map above. */
export default function DemoSearch({ active, count, onRun, onClear }: { active: boolean; count: number; onRun: () => void; onClear: () => void }) {
  return (
    <section className="demo-search" aria-label="Product search (demo)">
      <label className="demo-input">
        <Search size={16} aria-hidden />
        <input type="text" readOnly placeholder="Enter your product · আপনার পণ্যের নাম লিখুন" aria-label="Enter your product" />
      </label>
      <div className="demo-hint">
        <span><Bi bn="ডেমোর জন্য বেছে নিন" en="For demo purpose choose" sep=" · " /></span>
        <button type="button" className={`demo-btn${active ? " on" : ""}`} aria-pressed={active} onClick={active ? onClear : onRun}>
          🥟 <b>{DEMO_PRODUCT.en}</b> <span>Price: {DEMO_PRODUCT.price}/-</span> <span>Location: {DEMO_PRODUCT.place}</span>
        </button>
      </div>
      {active && (
        <p className="demo-result">
          <Bi bn={`ঢাকায় ৪০ টাকার ${DEMO_PRODUCT.bn} — ${count}টি দোকান ম্যাপে দেখানো হচ্ছে।`} en={`${count} Fuchka shops at ৳40 in Dhaka are shown on the map above.`} stack />{" "}
          <button type="button" className="demo-clear" onClick={onClear}>✕ Clear</button>
        </p>
      )}
    </section>
  );
}
