"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import { useCartHydration, useCartStore } from "@/lib/cart-store";
import { formatIrt, toPersianDigits } from "@/lib/format";

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 380,
  damping: 32,
};

export function CartDrawer() {
  const prefersReducedMotion = useReducedMotion();
  const hydrated = useCartHydration();
  const isOpen = useCartStore((s) => s.isDrawerOpen);
  const items = useCartStore((s) => s.items);
  const closeDrawer = useCartStore((s) => s.closeDrawer);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, closeDrawer]);

  const itemCount = hydrated ? items.reduce((sum, item) => sum + item.quantity, 0) : 0;
  const subtotal = hydrated ? items.reduce((sum, item) => sum + item.priceIrt * item.quantity, 0) : 0;

  return (
    <AnimatePresence>
      {isOpen ? (
        <div
          className="fixed inset-0 z-50"
          role="dialog"
          aria-modal="true"
          aria-label="سبد خرید"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-ink/25 backdrop-blur-xs"
          />

          <motion.aside
            initial={prefersReducedMotion ? { opacity: 0 } : { x: "-100%" }}
            animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: "-100%" }}
            transition={prefersReducedMotion ? { duration: 0 } : SPRING_TRANSITION}
            className="fixed inset-y-0 end-0 z-10 flex w-full max-w-[340px] flex-col border-s border-sage-100 bg-canvas"
          >
            <div className="flex h-16 items-center justify-between border-b border-sage-100 px-5">
              <div className="flex items-baseline gap-2">
                <h2 className="text-base font-extrabold text-ink">سبد خرید</h2>
                {hydrated && itemCount > 0 ? (
                  <span className="text-xs tabular-nums text-ink-muted">
                    ({toPersianDigits(itemCount)} جفت)
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="بستن سبد خرید"
                className="grid h-9 w-9 place-items-center rounded-[8px] text-ink-muted transition-colors hover:bg-sage-50 hover:text-ink"
              >
                <X className="h-4.5 w-4.5" strokeWidth={1.8} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {!hydrated ? (
                <div className="space-y-4 py-2">
                  {[0, 1].map((idx) => (
                    <div key={idx} className="flex gap-3 border-b border-sage-100 pb-4">
                      <div className="h-20 w-16 shrink-0 animate-pulse rounded-[8px] bg-sage-50" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3.5 w-3/4 animate-pulse rounded bg-sage-50" />
                        <div className="h-3 w-1/2 animate-pulse rounded bg-sage-50" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                  <span className="grid h-12 w-12 place-items-center rounded-[10px] border border-sage-100 bg-sage-50/50 text-sage-700">
                    <ShoppingBag className="h-5 w-5" strokeWidth={1.7} />
                  </span>
                  <p className="mt-4 text-sm font-semibold text-ink">سبد خرید شما خالی است</p>
                  <p className="mt-1.5 max-w-[220px] text-xs leading-6 text-ink-muted">
                    مدل‌های چرم طبیعی، کتونی و صندل‌های دست‌دوز را در کلکسیون ببینید.
                  </p>
                  <Link
                    href="/shop"
                    onClick={closeDrawer}
                    className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-sage-700 transition-colors hover:text-[#5E6E46]"
                  >
                    <span>مشاهده کلکسیون</span>
                    <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-sage-100">
                  {items.map((item) => (
                    <li key={item.variantId} className="flex gap-3.5 py-4 first:pt-1 last:pb-1">
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={closeDrawer}
                        className="h-20 w-16 shrink-0 overflow-hidden rounded-[8px] bg-sage-50/45 p-1"
                      >
                        <ProductImage
                          src={item.imageUrl}
                          alt={item.title}
                          hexCode={item.colorwayHex}
                          bare
                          className="h-full w-full !aspect-auto rounded-none"
                        />
                      </Link>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/product/${item.slug}`}
                            onClick={closeDrawer}
                            className="line-clamp-2 text-xs font-semibold leading-5 text-ink transition-colors hover:text-sage-700"
                          >
                            {item.title.replace(/([A-Z]+)-(\d+)/g, "$1\u2011$2")}
                          </Link>
                          <button
                            type="button"
                            aria-label={`حذف ${item.title}`}
                            onClick={() => removeItem(item.variantId)}
                            className="grid h-7 w-7 shrink-0 place-items-center rounded-[6px] text-ink-muted transition-colors hover:bg-sage-50 hover:text-ink"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                          </button>
                        </div>

                        <p className="mt-1 text-[11px] text-ink-muted">
                          {item.colorwayName} · سایز {toPersianDigits(item.size)}
                        </p>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center rounded-[8px] border border-sage-100 bg-canvas">
                            <button
                              type="button"
                              aria-label="کاهش تعداد"
                              onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                              className="grid h-7 w-7 place-items-center text-ink-muted transition-colors hover:text-ink"
                            >
                              <Minus className="h-3 w-3" strokeWidth={1.8} />
                            </button>
                            <span className="w-7 text-center text-xs font-medium tabular-nums text-ink">
                              {toPersianDigits(item.quantity)}
                            </span>
                            <button
                              type="button"
                              aria-label="افزایش تعداد"
                              onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                              disabled={item.quantity >= item.maxStock}
                              className="grid h-7 w-7 place-items-center text-ink-muted transition-colors hover:text-ink disabled:opacity-40"
                            >
                              <Plus className="h-3 w-3" strokeWidth={1.8} />
                            </button>
                          </div>

                          <span className="text-xs font-semibold tabular-nums text-ink">
                            {formatIrt(item.priceIrt * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {hydrated && items.length > 0 ? (
              <div className="border-t border-sage-100 bg-canvas px-5 py-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ink-muted">جمع جزء</span>
                  <span className="font-bold tabular-nums text-ink">{formatIrt(subtotal)}</span>
                </div>
                <Link
                  href="/checkout"
                  onClick={closeDrawer}
                  className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-[22px] bg-sage-700 px-5 py-2.5 text-[15px] font-semibold text-canvas transition-colors hover:bg-[#4C5A38]"
                >
                  تکمیل خرید
                </Link>
              </div>
            ) : null}
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
