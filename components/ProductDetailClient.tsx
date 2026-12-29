"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Ruler, ShoppingBag } from "lucide-react";
import { GrainOverlay } from "@/components/GrainOverlay";
import { ProductCard } from "@/components/ProductCard";
import { ProductImage } from "@/components/ProductImage";
import { ReserveModal } from "@/components/ReserveModal";
import { SizeGuideModal } from "@/components/SizeGuideModal";
import { useCartStore, type CartItem } from "@/lib/cart-store";
import { formatIrt, formatPercent, toPersianDigits } from "@/lib/format";
import { storeConfig, storePolicies } from "@/lib/store-config";
import type { ProductHitDTO } from "@/lib/product-search";

export type ProductDetailDTO = {
  id: string;
  slug: string;
  skuCode: string;
  title: string;
  subtitle: string;
  description: string;
  audience: "مردانه" | "زنانه" | "بچگانه";
  category: string;
  material: string;
  tagsJson: string;
  priceIrt: number;
  compareAtIrt: number | null;
  inStock: boolean;
  featured: boolean;
  popularity: number;
  isPlaceholder: boolean;
  colorways: Array<{
    id: string;
    productId: string;
    name: string;
    hexCode: string;
    images: Array<{ url: string; alt: string; angle: "side" | "top" }>;
  }>;
  variants: Array<{
    id: string;
    colorwayId: string;
    sku: string;
    size: number;
    stockQty: number;
    storeStockQty: number;
  }>;
};

type Props = {
  product: ProductDetailDTO;
  relatedProducts?: ProductHitDTO[];
};

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 380,
  damping: 32,
};

export function ProductDetailClient({ product, relatedProducts = [] }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const addItem = useCartStore((s) => s.addItem);
  const openDrawer = useCartStore((s) => s.openDrawer);

  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [reserveOpen, setReserveOpen] = useState(false);
  const [storeStockAdjustments, setStoreStockAdjustments] = useState<Record<string, number>>({});
  const [selectedSize, setSelectedSize] = useState<number | null>(null);
  const [galleryAngle, setGalleryAngle] = useState<"side" | "top">("side");

  const colorways = product.colorways;
  const colorParam = searchParams.get("color");
  const colorIndex = useMemo(() => {
    if (!colorParam) return 0;
    const idx = colorways.findIndex((cw) => cw.id === colorParam);
    return idx >= 0 ? idx : 0;
  }, [colorParam, colorways]);

  const activeColorway = colorways[colorIndex] ?? colorways[0];

  const syncColorParam = useCallback(
    (cwId: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("color", cwId);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const variantsForColor = useMemo(() => {
    if (!activeColorway) return [];
    return product.variants
      .filter((v) => v.colorwayId === activeColorway.id)
      .sort((a, b) => a.size - b.size);
  }, [product.variants, activeColorway]);

  const selectedVariant = useMemo(() => {
    if (selectedSize == null || !activeColorway) return null;
    return (
      variantsForColor.find((v) => v.size === selectedSize && v.colorwayId === activeColorway.id) ??
      null
    );
  }, [variantsForColor, selectedSize, activeColorway]);

  const activeImages = activeColorway?.images ?? [];
  const sideImg = activeImages.find((img) => img.angle === "side") ?? activeImages[0];
  const topImg = activeImages.find((img) => img.angle === "top");
  const displayImg =
    galleryAngle === "top" && topImg
      ? topImg
      : sideImg ?? { url: "placeholder://sneaker/side", alt: product.title };

  const selectedStoreStock = selectedVariant
    ? Math.max(0, selectedVariant.storeStockQty - (storeStockAdjustments[selectedVariant.id] ?? 0))
    : 0;
  const canAddToCart = Boolean(selectedVariant && selectedVariant.stockQty > 0);
  const canReserve = Boolean(selectedVariant && selectedStoreStock > 0);
  const discountPercent =
    product.compareAtIrt && product.compareAtIrt > product.priceIrt
      ? formatPercent(1 - product.priceIrt / product.compareAtIrt)
      : null;

  function handleAddToCart() {
    if (!selectedVariant || !activeColorway || selectedVariant.stockQty <= 0) return;
    const imageUrl =
      activeImages.find((img) => img.angle === "side")?.url ??
      activeImages[0]?.url ??
      "placeholder://sneaker/side";

    const item: Omit<CartItem, "quantity"> = {
      variantId: selectedVariant.id,
      productId: product.id,
      slug: product.slug,
      title: product.title,
      colorwayName: activeColorway.name,
      colorwayHex: activeColorway.hexCode,
      imageUrl,
      size: selectedVariant.size,
      priceIrt: product.priceIrt,
      maxStock: selectedVariant.stockQty,
    };
    addItem(item, 1);
    openDrawer();
  }

  function handleReserved() {
    if (!selectedVariant) return;
    const variantId = selectedVariant.id;
    setStoreStockAdjustments((prev) => ({
      ...prev,
      [variantId]: (prev[variantId] ?? 0) + 1,
    }));
  }

  const galleryTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div>
      {/* Breadcrumb */}
      <nav aria-label="مسیر صفحه" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
        <Link href="/shop" className="transition-colors hover:text-ink">
          همه محصولات
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/shop?audience=${encodeURIComponent(product.audience)}`}
          className="transition-colors hover:text-ink"
        >
          {product.audience}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate text-ink">{product.title}</span>
      </nav>

      {/* Desktop 35% Gallery / 65% Buy-Box Split */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,35fr)_minmax(0,65fr)] lg:items-start lg:gap-12">
        {/* 35% Gallery Column */}
        <div className="space-y-3 lg:sticky lg:top-24">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[10px] bg-sage-50/45">
            <GrainOverlay />
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${activeColorway?.id ?? "default"}-${galleryAngle}`}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.985 }}
                transition={galleryTransition}
                className="relative z-10 flex h-full w-full items-center justify-center p-4 sm:p-6"
              >
                <ProductImage
                  src={displayImg.url}
                  alt={displayImg.alt}
                  hexCode={activeColorway?.hexCode}
                  category={product.category}
                  angle={galleryAngle}
                  priority
                  bare
                  className="h-full w-full !aspect-auto rounded-none"
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {sideImg || topImg ? (
            <div className="grid grid-cols-2 gap-3">
              {sideImg ? (
                <button
                  type="button"
                  onClick={() => setGalleryAngle("side")}
                  aria-pressed={galleryAngle === "side"}
                  className={`flex items-center gap-3 rounded-[8px] border p-2 text-start transition-colors ${
                    galleryAngle === "side"
                      ? "border-sage-700 bg-sage-50/70 text-ink"
                      : "border-sage-100 bg-canvas text-ink-muted hover:border-sage-400 hover:text-ink"
                  }`}
                >
                  <div className="h-12 w-14 shrink-0 overflow-hidden rounded-[6px] bg-sage-50/60">
                    <ProductImage
                      src={sideImg.url}
                      alt={sideImg.alt}
                      hexCode={activeColorway?.hexCode}
                      category={product.category}
                      angle="side"
                      bare
                      className="h-full w-full !aspect-auto rounded-none"
                    />
                  </div>
                  <span className="text-xs font-medium">نمای کناری</span>
                </button>
              ) : null}

              {topImg ? (
                <button
                  type="button"
                  onClick={() => setGalleryAngle("top")}
                  aria-pressed={galleryAngle === "top"}
                  className={`flex items-center gap-3 rounded-[8px] border p-2 text-start transition-colors ${
                    galleryAngle === "top"
                      ? "border-sage-700 bg-sage-50/70 text-ink"
                      : "border-sage-100 bg-canvas text-ink-muted hover:border-sage-400 hover:text-ink"
                  }`}
                >
                  <div className="h-12 w-14 shrink-0 overflow-hidden rounded-[6px] bg-sage-50/60">
                    <ProductImage
                      src={topImg.url}
                      alt={topImg.alt}
                      hexCode={activeColorway?.hexCode}
                      category={product.category}
                      angle="top"
                      bare
                      className="h-full w-full !aspect-auto rounded-none"
                    />
                  </div>
                  <span className="text-xs font-medium">نمای از بالا</span>
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* 65% Editorial Buy Box */}
        <div className="space-y-6">
          <div className="border-b border-sage-100 pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
              <span>
                {product.audience} · {product.category} · {product.material}
              </span>
              <span dir="ltr" className="font-mono text-[11px] text-ink-muted">
                {product.skuCode}
              </span>
            </div>

            <h1 className="mt-3 text-balance text-2xl font-extrabold leading-tight tracking-tight text-ink sm:text-3xl lg:text-4xl">
              {product.title}
            </h1>

            {product.subtitle ? (
              <p className="mt-2.5 text-[15px] leading-7 text-ink-muted">{product.subtitle}</p>
            ) : null}

            <div className="mt-5 flex flex-wrap items-baseline gap-3">
              <span className="text-2xl font-extrabold tabular-nums text-ink">
                {formatIrt(product.priceIrt)}
              </span>
              {product.compareAtIrt ? (
                <span className="text-sm tabular-nums text-ink-muted line-through">
                  {formatIrt(product.compareAtIrt)}
                </span>
              ) : null}
              {discountPercent ? (
                <span className="text-xs font-medium text-sage-700">
                  {discountPercent} تخفیف
                </span>
              ) : null}
            </div>
          </div>

          {/* Tactile Colorway Swatches */}
          {colorways.length > 0 ? (
            <div>
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-ink">رنگ‌بندی</span>
                <span className="text-xs text-ink-muted">{activeColorway?.name}</span>
              </div>
              <div className="flex flex-wrap items-center gap-3" role="group" aria-label="انتخاب رنگ‌بندی">
                {colorways.map((cw, idx) => {
                  const isSelected = idx === colorIndex;
                  return (
                    <button
                      key={cw.id}
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={`رنگ ${cw.name}`}
                      title={cw.name}
                      onClick={() => {
                        setSelectedSize(null);
                        setGalleryAngle("side");
                        syncColorParam(cw.id);
                      }}
                      className={`h-9 w-9 rounded-full border transition-transform ${
                        isSelected
                          ? "border-canvas ring-2 ring-sage-700 ring-offset-2 ring-offset-canvas"
                          : "border-sage-200 hover:scale-105 hover:border-sage-400"
                      }`}
                      style={{ backgroundColor: cw.hexCode }}
                    />
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Squared EU Size Matrix */}
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-ink">انتخاب سایز (EU)</span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-sage-700 underline-offset-4 transition-colors hover:text-[#5E6E46] hover:underline"
              >
                <Ruler className="h-3.5 w-3.5" strokeWidth={1.8} />
                راهنمای سایز
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {variantsForColor.map((v) => {
                const isOut = v.stockQty <= 0;
                const isSelected = selectedSize === v.size;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={isOut}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedSize(v.size)}
                    className={`relative flex h-11 items-center justify-center overflow-hidden rounded-[8px] border text-sm tabular-nums transition-colors ${
                      isOut
                        ? "cursor-not-allowed border-sage-100 bg-sage-50/35 text-ink-muted/50"
                        : isSelected
                          ? "border-sage-700 font-semibold text-canvas"
                          : "border-sage-100 bg-canvas text-ink hover:border-sage-400"
                    }`}
                    aria-label={
                      isOut
                        ? `سایز ${toPersianDigits(v.size)} ناموجود`
                        : `سایز ${toPersianDigits(v.size)}`
                    }
                  >
                    {isSelected && !isOut ? (
                      <motion.span
                        layoutId="pdp-size-active"
                        transition={prefersReducedMotion ? { duration: 0 } : SPRING_TRANSITION}
                        className="absolute inset-0 bg-sage-700"
                      />
                    ) : null}
                    {isOut ? (
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        className="pointer-events-none absolute inset-0 h-full w-full"
                      >
                        <line
                          x1="0"
                          y1="100"
                          x2="100"
                          y2="0"
                          stroke="#CFE1B9"
                          strokeWidth="1.5"
                          vectorEffect="non-scaling-stroke"
                        />
                      </svg>
                    ) : null}
                    <span className="relative z-10">{toPersianDigits(v.size)}</span>
                  </button>
                );
              })}
            </div>

            {!selectedSize ? (
              <p className="mt-2.5 text-xs text-ink-muted">
                برای افزودن به سبد خرید، ابتدا سایز خود را انتخاب کنید.
              </p>
            ) : null}
          </div>

          {/* Primary CTA + Secondary In-Store Action */}
          <div className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!canAddToCart}
                className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[22px] bg-sage-700 px-7 py-3 text-[15px] font-semibold text-canvas transition-colors hover:bg-[#4C5A38] disabled:cursor-not-allowed disabled:opacity-45 sm:flex-initial"
              >
                <ShoppingBag className="h-4.5 w-4.5" strokeWidth={1.8} />
                <span>افزودن به سبد خرید</span>
              </button>

              <button
                type="button"
                onClick={() => setReserveOpen(true)}
                disabled={!canReserve}
                className="inline-flex min-h-12 items-center justify-center rounded-[8px] border border-sage-100 bg-canvas px-5 py-3 text-sm font-medium text-ink transition-colors hover:border-sage-400 hover:bg-sage-50/40 disabled:cursor-not-allowed disabled:opacity-45"
              >
                رزرو برای پرو حضوری
              </button>
            </div>
            <p className="text-xs leading-6 text-ink-muted">
              ارسال پستی به سراسر کشور یا پیک درون‌شهری اصفهان · هزینه ارسال{" "}
              {storePolicies.shipping.cost} · رزرو حضوری رایگان با{" "}
              {toPersianDigits(storePolicies.inStoreHoldHours)} ساعت نگه‌داری.
            </p>
          </div>

          {/* Hairline-Separated In-Store Availability Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-sage-100 py-3.5 text-sm">
            <span className="text-ink-muted">موجودی فروشگاه حضوری اصفهان</span>
            {selectedVariant ? (
              selectedStoreStock > 0 ? (
                <span className="font-semibold tabular-nums text-sage-700">
                  موجود برای پرو ({toPersianDigits(selectedStoreStock)} جفت)
                </span>
              ) : (
                <span className="text-ink-muted">در شعبه ناموجود (ارسال از انبار)</span>
              )
            ) : (
              <span className="text-xs text-ink-muted">پس از انتخاب سایز نمایش داده می‌شود</span>
            )}
          </div>

          {/* Editorial Description & Specs */}
          {product.description ? (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-ink">معرفی و مشخصات</h2>
              <p className="whitespace-pre-line text-[15px] leading-7 text-ink-muted">
                {product.description}
              </p>
              <dl className="divide-y divide-sage-100 border-t border-sage-100 text-sm">
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-ink-muted">جنس رویه</dt>
                  <dd className="font-medium text-ink">{product.material}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-ink-muted">مناسب برای</dt>
                  <dd className="font-medium text-ink">{product.audience}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-ink-muted">دسته‌بندی</dt>
                  <dd className="font-medium text-ink">{product.category}</dd>
                </div>
              </dl>

              <div className="mt-5 border-t border-sage-100 pt-4">
                <h3 className="text-sm font-semibold text-ink">ارسال، تعویض و مرجوعی</h3>
                <dl className="mt-2 divide-y divide-sage-100 text-sm">
                  <div className="flex items-start justify-between gap-4 py-2.5">
                    <dt className="shrink-0 text-ink-muted">روش‌های ارسال</dt>
                    <dd className="text-end leading-6 text-ink">{storePolicies.shipping.methods}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-ink-muted">هزینه ارسال</dt>
                    <dd className="font-medium text-sage-700">{storePolicies.shipping.cost}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 py-2.5">
                    <dt className="shrink-0 text-ink-muted">تعویض سایز</dt>
                    <dd className="text-end leading-6 text-ink">
                      {storePolicies.exchange.allowed} {storePolicies.exchange.shippingCost}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 py-2.5">
                    <dt className="shrink-0 text-ink-muted">مرجوعی</dt>
                    <dd className="text-end font-medium text-ink">{storePolicies.exchange.noReturn}</dd>
                  </div>
                </dl>
                <p className="mt-3 text-xs leading-6 text-ink-muted">
                  پشتیبانی و هماهنگی سفارش در تلگرام{" "}
                  <a
                    href={storeConfig.telegramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-sage-700 underline-offset-4 hover:text-[#5E6E46] hover:underline"
                  >
                    {storeConfig.telegramHandle}
                  </a>
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Related Products Strip */}
      {relatedProducts.length > 0 ? (
        <section className="mt-14 border-t border-sage-100 pt-12 sm:mt-20 sm:pt-14">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-sage-700">پیشنهاد مکمل</p>
              <h2 className="mt-1 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                مدل‌های مشابه
              </h2>
            </div>
            <Link
              href={`/shop?audience=${encodeURIComponent(product.audience)}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-sage-700 transition-colors hover:text-[#5E6E46]"
            >
              مشاهده همه
              <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
            {relatedProducts.map((related) => (
              <ProductCard key={related.id} product={related} />
            ))}
          </div>
        </section>
      ) : null}

      <ReserveModal
        isOpen={reserveOpen && selectedVariant !== null}
        onClose={() => setReserveOpen(false)}
        productTitle={product.title}
        colorwayName={activeColorway?.name ?? ""}
        size={selectedVariant?.size ?? 0}
        variantId={selectedVariant?.id ?? ""}
        storeStockQty={selectedStoreStock}
        onReserved={handleReserved}
      />

      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        audience={product.audience}
      />
    </div>
  );
}
