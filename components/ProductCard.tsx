"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ProductImage } from "@/components/ProductImage";
import { formatIrt } from "@/lib/format";
import type { ProductHitDTO } from "@/lib/product-search";

type ProductCardProps = {
  product: ProductHitDTO;
  priority?: boolean;
};

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeColorIndex, setActiveColorIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const activeColorway = product.colorways[activeColorIndex] ?? product.colorways[0];
  const sideImage =
    activeColorway?.images.find((image) => image.angle === "side") ?? activeColorway?.images[0];
  const topImage = activeColorway?.images.find((image) => image.angle === "top");
  const hasTopAngle = Boolean(topImage);

  const productHref = activeColorway
    ? `/product/${product.slug}?color=${activeColorway.id}`
    : `/product/${product.slug}`;

  const transition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <article className="group flex flex-col">
      <Link
        href={productHref}
        aria-label={product.title}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
        className="relative block aspect-[4/5] w-full overflow-hidden rounded-[10px] bg-sage-50/45"
      >
        <motion.div
          animate={{
            opacity: isHovered && hasTopAngle ? 0 : 1,
            scale: isHovered && !prefersReducedMotion ? 1.03 : 1,
          }}
          transition={transition}
          className="absolute inset-0 flex items-center justify-center p-2"
        >
          <ProductImage
            src={sideImage?.url ?? "placeholder://sneaker/side"}
            alt={sideImage?.alt ?? product.title}
            hexCode={activeColorway?.hexCode}
            category={product.category}
            angle="side"
            priority={priority}
            bare
            className="h-full w-full !aspect-auto rounded-none"
          />
        </motion.div>

        {topImage ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{
              opacity: isHovered ? 1 : 0,
              scale: isHovered && !prefersReducedMotion ? 1.03 : 1,
            }}
            transition={transition}
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center p-2"
          >
            <ProductImage
              src={topImage.url}
              alt={topImage.alt}
              hexCode={activeColorway?.hexCode}
              category={product.category}
              angle="top"
              bare
              className="h-full w-full !aspect-auto rounded-none"
            />
          </motion.div>
        ) : null}
      </Link>

      {/* Live colorway dots */}
      {product.colorways.length > 0 ? (
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5" role="group" aria-label="انتخاب رنگ">
            {product.colorways.map((colorway, index) => {
              const isSelected = index === activeColorIndex;
              return (
                <button
                  key={colorway.id}
                  type="button"
                  title={colorway.name}
                  aria-label={`رنگ ${colorway.name}`}
                  aria-pressed={isSelected}
                  onClick={() => setActiveColorIndex(index)}
                  onMouseEnter={() => setActiveColorIndex(index)}
                  onFocus={() => setActiveColorIndex(index)}
                  className="grid h-6 w-6 place-items-center rounded-full"
                >
                  <span
                    className={`h-3.5 w-3.5 rounded-full border transition-transform ${
                      isSelected
                        ? "border-canvas ring-1 ring-sage-700 ring-offset-2 ring-offset-canvas"
                        : "border-sage-200 hover:scale-110"
                    }`}
                    style={{ backgroundColor: colorway.hexCode }}
                  />
                </button>
              );
            })}
          </div>
          {activeColorway ? (
            <span className="truncate text-[11px] text-ink-muted">{activeColorway.name}</span>
          ) : null}
        </div>
      ) : null}

      {/* Editorial metadata */}
      <Link href={productHref} className="mt-1.5 block space-y-1">
        <h3 className="text-[15px] font-semibold leading-snug text-ink transition-colors group-hover:text-sage-700">
          {product.title.replace(/([A-Z]+)-(\d+)/g, "$1\u2011$2")}
        </h3>
        <p className="text-xs text-ink-muted">
          {product.material} · {product.audience}
          {!product.inStock ? " · ناموجود" : ""}
        </p>
        <div className="flex flex-wrap items-baseline gap-2.5 pt-0.5">
          <span className="text-sm font-semibold tabular-nums text-ink">
            {formatIrt(product.priceIrt)}
          </span>
          {product.compareAtIrt ? (
            <span className="text-xs tabular-nums text-ink-muted line-through">
              {formatIrt(product.compareAtIrt)}
            </span>
          ) : null}
        </div>
      </Link>
    </article>
  );
}
