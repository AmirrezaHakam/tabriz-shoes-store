"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Search, X } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import { formatIrt } from "@/lib/format";
import type { ProductHitDTO, ProductSearchResponse } from "@/lib/product-search";

const QUICK_QUERIES = ["چرم تبریز", "صندل زنانه", "کتونی اسپورت"] as const;

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 380,
  damping: 32,
};

type SearchModalProps = {
  open: boolean;
  onClose: () => void;
};

export function SearchModal({ open, onClose }: SearchModalProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductHitDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    if (!open) {
      return;
    }

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);

    return () => window.clearTimeout(focusTimer);
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/products?q=${encodeURIComponent(trimmed)}&limit=6`,
          { signal: controller.signal },
        );
        if (!res.ok) {
          throw new Error(`Search failed: ${res.status}`);
        }
        const data = (await res.json()) as ProductSearchResponse;
        setResults(data.hits);
        setTotal(data.total);
        setActiveIndex(data.hits.length > 0 ? 0 : -1);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setResults([]);
          setTotal(0);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 200);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [open, query]);

  const trimmedQuery = query.trim();
  const showQuickQueries = trimmedQuery.length === 0;

  function handleQueryChange(nextValue: string) {
    setQuery(nextValue);
    if (!nextValue.trim()) {
      setResults([]);
      setTotal(0);
      setLoading(false);
      setActiveIndex(-1);
    }
  }

  function navigateToAllResults(term: string) {
    const clean = term.trim();
    onClose();
    router.push(clean ? `/shop?q=${encodeURIComponent(clean)}` : "/shop");
  }

  function navigateToProduct(hit: ProductHitDTO) {
    const colorId = hit.colorways[0]?.id;
    onClose();
    router.push(colorId ? `/product/${hit.slug}?color=${colorId}` : `/product/${hit.slug}`);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }

    const listLength = showQuickQueries ? QUICK_QUERIES.length : results.length;

    if (event.key === "ArrowDown" && listLength > 0) {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % listLength);
      return;
    }

    if (event.key === "ArrowUp" && listLength > 0) {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? listLength - 1 : prev - 1));
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      if (showQuickQueries && activeIndex >= 0 && QUICK_QUERIES[activeIndex]) {
        setQuery(QUICK_QUERIES[activeIndex]);
        setActiveIndex(0);
        return;
      }
      if (!showQuickQueries && activeIndex >= 0 && results[activeIndex]) {
        navigateToProduct(results[activeIndex]);
        return;
      }
      navigateToAllResults(query);
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-14 sm:pt-20"
          role="dialog"
          aria-modal="true"
          aria-label="جستجو در محصولات"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-ink/25 backdrop-blur-xs"
          />

          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.985 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
            transition={prefersReducedMotion ? { duration: 0 } : SPRING_TRANSITION}
            className="relative z-10 w-full max-w-2xl overflow-hidden rounded-card border border-sage-100 bg-canvas"
          >
            <div className="flex items-center gap-3 border-b border-sage-100 px-4 py-3.5">
              <Search className="h-4.5 w-4.5 shrink-0 text-sage-700" strokeWidth={1.8} />
              <input
                ref={inputRef}
                id="search-modal-input"
                name="q"
                type="search"
                value={query}
                onChange={(event) => handleQueryChange(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="جستجوی کفش، چرم، صندل، کتونی یا کد مدل..."
                className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none"
                aria-label="عبارت جستجو"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    handleQueryChange("");
                    inputRef.current?.focus();
                  }}
                  className="text-xs text-ink-muted transition-colors hover:text-ink"
                >
                  پاک کردن
                </button>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن جستجو"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-tile text-ink-muted transition-colors hover:bg-sage-50 hover:text-ink"
              >
                <X className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto">
              {showQuickQueries ? (
                <div className="p-4 sm:p-5">
                  <p className="text-xs font-medium text-ink-muted">جستجوهای پیشنهادی</p>
                  <div className="mt-3 divide-y divide-sage-100 border-t border-sage-100">
                    {QUICK_QUERIES.map((term, index) => {
                      const isActive = index === activeIndex;
                      return (
                        <button
                          key={term}
                          type="button"
                          onClick={() => {
                            setQuery(term);
                            setActiveIndex(0);
                          }}
                          onMouseEnter={() => setActiveIndex(index)}
                          className={`flex w-full items-center justify-between px-2 py-3 text-start text-sm transition-colors ${
                            isActive ? "bg-sage-50/70 text-ink" : "text-ink-muted hover:text-ink"
                          }`}
                        >
                          <span>{term}</span>
                          <ArrowLeft className="h-3.5 w-3.5 text-sage-700" strokeWidth={1.8} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : loading && results.length === 0 ? (
                <div className="space-y-3 p-4 sm:p-5">
                  {[0, 1, 2].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-3 border-b border-sage-100 pb-3 last:border-b-0"
                    >
                      <div className="h-14 w-16 shrink-0 animate-pulse rounded-tile bg-sage-50" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3.5 w-2/3 animate-pulse rounded bg-sage-50" />
                        <div className="h-3 w-1/3 animate-pulse rounded bg-sage-50" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : results.length > 0 ? (
                <div>
                  <ul className="divide-y divide-sage-100">
                    {results.map((hit, index) => {
                      const firstColorway = hit.colorways[0];
                      const sideImage =
                        firstColorway?.images.find((img) => img.angle === "side") ??
                        firstColorway?.images[0];
                      const isActive = index === activeIndex;
                      const href = firstColorway
                        ? `/product/${hit.slug}?color=${firstColorway.id}`
                        : `/product/${hit.slug}`;

                      return (
                        <li key={hit.id}>
                          <Link
                            href={href}
                            onClick={onClose}
                            onMouseEnter={() => setActiveIndex(index)}
                            className={`flex items-center gap-3.5 px-4 py-3 transition-colors ${
                              isActive ? "bg-sage-50/70" : "hover:bg-sage-50/45"
                            }`}
                          >
                            <div className="w-16 shrink-0 overflow-hidden rounded-tile bg-sage-50/60">
                              <ProductImage
                                src={sideImage?.url ?? `placeholder://sneaker/side`}
                                alt={sideImage?.alt ?? hit.title}
                                hexCode={firstColorway?.hexCode}
                                category={hit.category}
                                bare
                              />
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-ink">{hit.title}</p>
                              <p className="mt-0.5 text-xs text-ink-muted">
                                {hit.audience} · {hit.category}
                              </p>
                            </div>

                            <div className="shrink-0 text-end">
                              <p className="text-xs font-semibold tabular-nums text-ink sm:text-sm">
                                {formatIrt(hit.priceIrt)}
                              </p>
                              {!hit.inStock ? (
                                <p className="mt-0.5 text-[11px] text-ink-muted">ناموجود</p>
                              ) : null}
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="flex items-center justify-between border-t border-sage-100 bg-sage-50/40 px-4 py-3">
                    <span className="text-xs tabular-nums text-ink-muted">
                      {total > results.length
                        ? `نمایش ${results.length} از ${total} نتیجه`
                        : `${total} نتیجه`}
                    </span>
                    <Link
                      href={`/shop?q=${encodeURIComponent(trimmedQuery)}`}
                      onClick={onClose}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-700 transition-colors hover:text-[#5E6E46]"
                    >
                      مشاهده همه نتایج
                      <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.9} />
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="px-4 py-10 text-center">
                  <p className="text-sm font-medium text-ink">
                    نتیجه‌ای برای «{trimmedQuery}» پیدا نشد.
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    املای ساده‌تر یا کلیدواژه دیگری مثل «چرم طبیعی» یا «صندل» را امتحان کنید.
                  </p>
                  <Link
                    href="/shop"
                    onClick={onClose}
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-sage-700 hover:text-[#5E6E46]"
                  >
                    مشاهده همه محصولات
                    <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.9} />
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
