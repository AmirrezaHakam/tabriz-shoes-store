"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { GrainOverlay } from "@/components/GrainOverlay";
import { ProductImage } from "@/components/ProductImage";
import { formatIrt } from "@/lib/format";
import type { ProductHitDTO } from "@/lib/product-search";

export function HomeHeroShowcase({ product }: { product: ProductHitDTO }) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const colorways = product.colorways.slice(0, 3);
  const active = colorways[selectedIndex] ?? colorways[0];

  if (!active) {
    return null;
  }

  const sideImage =
    active.images.find((image) => image.angle === "side") ?? active.images[0];

  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-card border border-sage-100 bg-sage-50 p-5 sm:p-7">
      <GrainOverlay />

      <div className="relative z-10 flex items-center justify-between gap-3 border-b border-sage-100 pb-3 text-xs">
        <span className="font-medium text-ink">{product.title}</span>
        <span className="shrink-0 tabular-nums text-ink-muted">
          {formatIrt(product.priceIrt)}
        </span>
      </div>

      <Link
        href={`/product/${product.slug}?color=${active.id}`}
        className="relative z-10 my-4 block aspect-[4/3] w-full"
        aria-label={`${product.title} — ${active.name}`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active.id}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.985 }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.22 }}
            className="h-full w-full"
          >
            <ProductImage
              src={sideImage?.url ?? "placeholder://sneaker/side"}
              alt={sideImage?.alt ?? product.title}
              hexCode={active.hexCode}
              category={product.category}
              angle="side"
              priority
              bare
              className="h-full w-full !aspect-auto rounded-none"
            />
          </motion.div>
        </AnimatePresence>
      </Link>

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-sage-100 pt-4">
        <div className="flex items-center gap-2.5" role="group" aria-label="انتخاب رنگ مدل منتخب">
          {colorways.map((colorway, index) => {
            const isSelected = index === selectedIndex;
            return (
              <button
                key={colorway.id}
                type="button"
                onClick={() => setSelectedIndex(index)}
                aria-label={`رنگ ${colorway.name}`}
                aria-pressed={isSelected}
                className={`inline-flex items-center gap-1.5 rounded-tile px-2 py-1 text-xs transition-colors ${
                  isSelected
                    ? "bg-canvas font-semibold text-ink ring-1 ring-sage-700"
                    : "text-ink-muted hover:bg-canvas/60 hover:text-ink"
                }`}
              >
                <span
                  className="h-3 w-3 rounded-full border border-sage-200"
                  style={{ backgroundColor: colorway.hexCode }}
                />
                <span>{colorway.name}</span>
              </button>
            );
          })}
        </div>

        <Link
          href={`/product/${product.slug}?color=${active.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-sage-700 transition-colors hover:text-[#5E6E46]"
        >
          جزئیات مدل
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
        </Link>
      </div>
    </div>
  );
}
