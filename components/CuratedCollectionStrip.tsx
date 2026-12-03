"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import type { ProductHitDTO } from "@/lib/product-search";

const AUDIENCE_TABS = [
  { id: "همه", label: "همه" },
  { id: "مردانه", label: "مردانه" },
  { id: "زنانه", label: "زنانه" },
  { id: "بچگانه", label: "بچگانه" },
] as const;

type TabId = (typeof AUDIENCE_TABS)[number]["id"];

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 380,
  damping: 32,
};

export function CuratedCollectionStrip({
  products,
}: {
  products: ProductHitDTO[];
}) {
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<TabId>("همه");

  const visibleProducts = useMemo(() => {
    if (activeTab === "همه") {
      const featured = products.filter((item) => item.featured);
      const rest = products.filter((item) => !item.featured);
      return [...featured, ...rest].slice(0, 8);
    }
    return products.filter((item) => item.audience === activeTab).slice(0, 4);
  }, [activeTab, products]);

  const viewAllHref =
    activeTab === "همه"
      ? "/shop"
      : `/shop?audience=${encodeURIComponent(activeTab)}`;

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="flex flex-col gap-5 border-b border-sage-100 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-sage-700">گزیده فصل</p>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            منتخب کلکسیون
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
          <div
            role="tablist"
            aria-label="فیلتر کلکسیون بر اساس مخاطب"
            className="inline-flex items-center gap-1 rounded-tile border border-sage-100 bg-canvas p-1"
          >
            {AUDIENCE_TABS.map((tab) => {
              const isSelected = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative rounded-[6px] px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                    isSelected ? "text-canvas" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="curated-audience-tab"
                      transition={prefersReducedMotion ? { duration: 0 } : SPRING_TRANSITION}
                      className="absolute inset-0 rounded-[6px] bg-sage-700"
                    />
                  ) : null}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <Link
            href={viewAllHref}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-sage-700 transition-colors hover:text-[#5E6E46]"
          >
            مشاهده همه
            <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
          </Link>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeTab}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
          className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4"
        >
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
