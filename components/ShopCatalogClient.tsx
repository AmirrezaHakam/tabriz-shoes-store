"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown, ChevronLeft, ChevronRight, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { AUDIENCES, getSizesForAudience, isAudience, type Audience } from "@/lib/catalog";
import { formatIrt, formatNumber, toPersianDigits } from "@/lib/format";
import type { ProductOrderBy, ProductSearchResponse } from "@/lib/product-search";

const SORT_OPTIONS: ReadonlyArray<{ value: ProductOrderBy; label: string }> = [
  { value: "popular", label: "محبوب‌ترین" },
  { value: "newest", label: "جدیدترین" },
  { value: "price_asc", label: "ارزان‌ترین" },
  { value: "price_desc", label: "گران‌ترین" },
];

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 380,
  damping: 32,
};

type ActiveFilters = {
  q: string;
  audience: string;
  category: string;
  material: string;
  size: number | null;
  color: string;
  min_price: string;
  max_price: string;
  in_stock: boolean;
  orderby: ProductOrderBy;
  page: number;
};

function readFiltersFromSearchParams(params: { get: (key: string) => string | null }): ActiveFilters {
  const rawOrder = params.get("orderby");
  const orderby: ProductOrderBy =
    rawOrder === "newest" ||
    rawOrder === "price_asc" ||
    rawOrder === "price_desc" ||
    rawOrder === "popular"
      ? rawOrder
      : "popular";

  const rawSize = params.get("size");
  const parsedSize = rawSize && /^\d+$/.test(rawSize) ? Number.parseInt(rawSize, 10) : null;

  const rawPage = params.get("page");
  const parsedPage = rawPage && /^\d+$/.test(rawPage) ? Math.max(1, Number.parseInt(rawPage, 10)) : 1;

  return {
    q: params.get("q")?.trim() ?? "",
    audience: params.get("audience")?.trim() ?? "",
    category: params.get("category")?.trim() ?? "",
    material: params.get("material")?.trim() ?? "",
    size: parsedSize,
    color: params.get("color")?.trim() ?? "",
    min_price: params.get("min_price")?.trim() ?? "",
    max_price: params.get("max_price")?.trim() ?? "",
    in_stock: params.get("in_stock") === "true",
    orderby,
    page: parsedPage,
  };
}

function normalizeAsciiDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[^\d]/g, "");
}

function CollapsibleSection({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-sage-100 py-4 first:pt-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 text-start text-sm font-semibold text-ink"
      >
        <span>{title}</span>
        <ChevronDown
          className={`h-4 w-4 text-ink-muted transition-transform ${open ? "rotate-180" : ""}`}
          strokeWidth={1.8}
        />
      </button>
      {open ? <div className="mt-3.5">{children}</div> : null}
    </div>
  );
}

type FilterControlsProps = {
  filters: ActiveFilters;
  data: ProductSearchResponse;
  onUpdate: (patch: Partial<ActiveFilters>, resetPage?: boolean) => void;
  onResetAll: () => void;
};

function PriceRangeForm({
  initialMin,
  initialMax,
  priceRange,
  onApply,
}: {
  initialMin: string;
  initialMax: string;
  priceRange: { min: number; max: number };
  onApply: (min: string, max: string) => void;
}) {
  const [minDraft, setMinDraft] = useState(initialMin);
  const [maxDraft, setMaxDraft] = useState(initialMax);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    onApply(normalizeAsciiDigits(minDraft), normalizeAsciiDigits(maxDraft));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="min-price-input" className="block text-[11px] text-ink-muted">
            از قیمت
          </label>
          <input
            id="min-price-input"
            type="text"
            inputMode="numeric"
            dir="ltr"
            value={minDraft}
            onChange={(event) => setMinDraft(event.target.value)}
            placeholder={String(priceRange.min || "")}
            className="mt-1 h-9 w-full rounded-tile border border-sage-100 bg-canvas px-2.5 text-xs tabular-nums text-ink focus:border-sage-500 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="max-price-input" className="block text-[11px] text-ink-muted">
            تا قیمت
          </label>
          <input
            id="max-price-input"
            type="text"
            inputMode="numeric"
            dir="ltr"
            value={maxDraft}
            onChange={(event) => setMaxDraft(event.target.value)}
            placeholder={String(priceRange.max || "")}
            className="mt-1 h-9 w-full rounded-tile border border-sage-100 bg-canvas px-2.5 text-xs tabular-nums text-ink focus:border-sage-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
        <span className="tabular-nums">
          {formatIrt(priceRange.min)} – {formatIrt(priceRange.max)}
        </span>
      </div>

      <button
        type="submit"
        className="h-9 w-full rounded-tile border border-sage-200 bg-sage-50/60 text-xs font-medium text-ink transition-colors hover:border-sage-400 hover:bg-sage-50"
      >
        اعمال محدوده قیمت
      </button>
    </form>
  );
}

function FilterControls({ filters, data, onUpdate, onResetAll }: FilterControlsProps) {
  const sizeCountMap = useMemo(
    () => new Map(data.facets.sizes.map((entry) => [entry.value, entry.count])),
    [data.facets.sizes],
  );

  const selectedAudience: Audience | null = isAudience(filters.audience)
    ? filters.audience
    : null;

  const sizeGroups = useMemo(() => {
    if (selectedAudience) {
      return [
        {
          label: null as string | null,
          sizes: getSizesForAudience(selectedAudience),
        },
      ];
    }

    return AUDIENCES.map((audience) => ({
      label: audience,
      sizes: getSizesForAudience(audience),
    }));
  }, [selectedAudience]);

  function handleAudienceSelect(nextAudience: string) {
    const resolved = filters.audience === nextAudience ? "" : nextAudience;
    let nextSize = filters.size;
    if (resolved && isAudience(resolved) && nextSize !== null) {
      const allowed = getSizesForAudience(resolved);
      if (!allowed.includes(nextSize)) {
        nextSize = null;
      }
    }
    onUpdate({ audience: resolved, size: nextSize });
  }

  return (
    <div>
      {/* Audience */}
      <CollapsibleSection title="مخاطب">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onUpdate({ audience: "" })}
            className={`flex w-full items-center justify-between rounded-tile px-2.5 py-2 text-xs transition-colors ${
              !filters.audience
                ? "bg-sage-50 font-semibold text-ink"
                : "text-ink-muted hover:bg-sage-50/50 hover:text-ink"
            }`}
          >
            <span>همه</span>
            <span className="tabular-nums text-ink-muted">
              {formatNumber(
                data.facets.audiences.reduce((sum, entry) => sum + entry.count, 0),
              )}
            </span>
          </button>
          {data.facets.audiences.map((item) => {
            const isSelected = filters.audience === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => handleAudienceSelect(item.value)}
                className={`flex w-full items-center justify-between rounded-tile px-2.5 py-2 text-xs transition-colors ${
                  isSelected
                    ? "bg-sage-50 font-semibold text-ink"
                    : "text-ink-muted hover:bg-sage-50/50 hover:text-ink"
                }`}
              >
                <span>{item.value}</span>
                <span className="tabular-nums text-ink-muted">{formatNumber(item.count)}</span>
              </button>
            );
          })}
        </div>
      </CollapsibleSection>

      {/* Category */}
      <CollapsibleSection title="دسته‌بندی">
        <div className="space-y-1">
          {data.facets.categories.map((item) => {
            const isSelected = filters.category === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() =>
                  onUpdate({ category: isSelected ? "" : item.value })
                }
                className={`flex w-full items-center justify-between rounded-tile px-2.5 py-2 text-xs transition-colors ${
                  isSelected
                    ? "bg-sage-50 font-semibold text-ink"
                    : "text-ink-muted hover:bg-sage-50/50 hover:text-ink"
                }`}
              >
                <span>{item.value}</span>
                <span className="tabular-nums text-ink-muted">{formatNumber(item.count)}</span>
              </button>
            );
          })}
        </div>
      </CollapsibleSection>

      {/* Material */}
      <CollapsibleSection title="جنس رویه">
        <div className="space-y-1">
          {data.facets.materials.map((item) => {
            const isSelected = filters.material === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() =>
                  onUpdate({ material: isSelected ? "" : item.value })
                }
                className={`flex w-full items-center justify-between rounded-tile px-2.5 py-2 text-xs transition-colors ${
                  isSelected
                    ? "bg-sage-50 font-semibold text-ink"
                    : "text-ink-muted hover:bg-sage-50/50 hover:text-ink"
                }`}
              >
                <span>{item.value}</span>
                <span className="tabular-nums text-ink-muted">{formatNumber(item.count)}</span>
              </button>
            );
          })}
        </div>
      </CollapsibleSection>

      {/* Audience-aware EU Size Grid */}
      <CollapsibleSection title="سایز (EU)">
        <div className="space-y-3.5">
          {sizeGroups.map((group) => (
            <div key={group.label ?? "selected"}>
              {group.label ? (
                <p className="mb-1.5 text-[11px] font-medium text-ink-muted">{group.label}</p>
              ) : null}
              <div className="grid grid-cols-4 gap-1.5">
                {group.sizes.map((size) => {
                  const isSelected = filters.size === size;
                  const count = sizeCountMap.get(size) ?? 0;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => onUpdate({ size: isSelected ? null : size })}
                      aria-pressed={isSelected}
                      className={`flex h-9 items-center justify-center rounded-tile border text-xs tabular-nums transition-colors ${
                        isSelected
                          ? "border-sage-700 bg-sage-700 font-semibold text-canvas"
                          : count === 0
                            ? "border-sage-100/70 bg-canvas text-ink-muted/50 hover:border-sage-200"
                            : "border-sage-100 bg-canvas text-ink hover:border-sage-400"
                      }`}
                    >
                      {toPersianDigits(size)}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </CollapsibleSection>

      {/* Colorway Dots */}
      <CollapsibleSection title="رنگ‌بندی">
        <div className="flex flex-wrap gap-2.5">
          {data.facets.colors.map((item) => {
            const isSelected = filters.color === item.value;
            return (
              <button
                key={item.value}
                type="button"
                title={`${item.value} (${formatNumber(item.count)})`}
                aria-label={`فیلتر رنگ ${item.value}`}
                aria-pressed={isSelected}
                onClick={() => onUpdate({ color: isSelected ? "" : item.value })}
                className={`inline-flex items-center gap-1.5 rounded-tile border px-2 py-1 text-[11px] transition-colors ${
                  isSelected
                    ? "border-sage-700 bg-sage-50 font-semibold text-ink"
                    : "border-sage-100 bg-canvas text-ink-muted hover:border-sage-400 hover:text-ink"
                }`}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-sage-200"
                  style={{ backgroundColor: item.hexCode }}
                />
                <span>{item.value}</span>
              </button>
            );
          })}
        </div>
      </CollapsibleSection>

      {/* Toman Price Range */}
      <CollapsibleSection title="محدوده قیمت (تومان)">
        <PriceRangeForm
          key={`${filters.min_price}-${filters.max_price}`}
          initialMin={filters.min_price}
          initialMax={filters.max_price}
          priceRange={data.facets.priceRange}
          onApply={(min_price, max_price) => onUpdate({ min_price, max_price })}
        />
      </CollapsibleSection>

      {/* In-stock toggle */}
      <div className="flex items-center justify-between gap-3 py-4">
        <span id="in-stock-label" className="text-sm font-medium text-ink">
          فقط کالاهای موجود
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={filters.in_stock}
          aria-labelledby="in-stock-label"
          onClick={() => onUpdate({ in_stock: !filters.in_stock })}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
            filters.in_stock
              ? "border-sage-700 bg-sage-700"
              : "border-sage-200 bg-sage-100/70"
          }`}
        >
          <span
            className={`inline-block h-4 w-4 rounded-full bg-canvas transition-transform ${
              filters.in_stock ? "-translate-x-5" : "-translate-x-1"
            }`}
          />
        </button>
      </div>

      <button
        type="button"
        onClick={onResetAll}
        className="mt-1 w-full rounded-tile border border-sage-100 py-2 text-xs text-ink-muted transition-colors hover:border-sage-400 hover:text-ink"
      >
        پاک کردن همه فیلترها
      </button>
    </div>
  );
}

export function ShopCatalogClient({
  initialData,
  initialQueryString,
}: {
  initialData: ProductSearchResponse;
  initialQueryString: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const [data, setData] = useState<ProductSearchResponse>(initialData);
  const [loading, setLoading] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const lastFetchedQueryRef = useRef<string>(initialQueryString);

  const currentQueryString = searchParams.toString();
  const filters = useMemo(() => readFiltersFromSearchParams(searchParams), [searchParams]);

  useEffect(() => {
    if (currentQueryString === lastFetchedQueryRef.current) {
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    fetch(`/api/products${currentQueryString ? `?${currentQueryString}` : ""}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as ProductSearchResponse;
      })
      .then((nextData) => {
        lastFetchedQueryRef.current = currentQueryString;
        setData(nextData);
      })
      .catch((error) => {
        if ((error as Error).name !== "AbortError") {
          console.error("Failed to fetch filtered products:", error);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [currentQueryString]);

  const updateFilters = useCallback(
    (patch: Partial<ActiveFilters>, resetPage = true) => {
      const next: ActiveFilters = {
        ...filters,
        ...patch,
        page: resetPage ? 1 : (patch.page ?? filters.page),
      };

      const params = new URLSearchParams();
      if (next.q) params.set("q", next.q);
      if (next.audience) params.set("audience", next.audience);
      if (next.category) params.set("category", next.category);
      if (next.material) params.set("material", next.material);
      if (next.size !== null) params.set("size", String(next.size));
      if (next.color) params.set("color", next.color);
      if (next.min_price) params.set("min_price", next.min_price);
      if (next.max_price) params.set("max_price", next.max_price);
      if (next.in_stock) params.set("in_stock", "true");
      if (next.orderby !== "popular") params.set("orderby", next.orderby);
      if (next.page > 1) params.set("page", String(next.page));

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );

  const resetAllFilters = useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
    if (filters.q) {
      chips.push({
        key: "q",
        label: `جستجو: ${filters.q}`,
        onRemove: () => updateFilters({ q: "" }),
      });
    }
    if (filters.audience) {
      chips.push({
        key: "audience",
        label: filters.audience,
        onRemove: () => updateFilters({ audience: "" }),
      });
    }
    if (filters.category) {
      chips.push({
        key: "category",
        label: filters.category,
        onRemove: () => updateFilters({ category: "" }),
      });
    }
    if (filters.material) {
      chips.push({
        key: "material",
        label: filters.material,
        onRemove: () => updateFilters({ material: "" }),
      });
    }
    if (filters.size !== null) {
      chips.push({
        key: "size",
        label: `سایز ${toPersianDigits(filters.size)}`,
        onRemove: () => updateFilters({ size: null }),
      });
    }
    if (filters.color) {
      chips.push({
        key: "color",
        label: `رنگ ${filters.color}`,
        onRemove: () => updateFilters({ color: "" }),
      });
    }
    if (filters.min_price) {
      chips.push({
        key: "min_price",
        label: `از ${formatIrt(Number(filters.min_price))}`,
        onRemove: () => updateFilters({ min_price: "" }),
      });
    }
    if (filters.max_price) {
      chips.push({
        key: "max_price",
        label: `تا ${formatIrt(Number(filters.max_price))}`,
        onRemove: () => updateFilters({ max_price: "" }),
      });
    }
    if (filters.in_stock) {
      chips.push({
        key: "in_stock",
        label: "فقط موجود",
        onRemove: () => updateFilters({ in_stock: false }),
      });
    }
    return chips;
  }, [filters, updateFilters]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Page Title */}
      <div className="border-b border-sage-100 pb-6">
        <p className="text-xs font-medium text-sage-700">کلکسیون کیف و کفش تبریز</p>
        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {filters.audience
              ? `کفش ${filters.audience}`
              : filters.category
                ? filters.category
                : filters.material
                  ? `کفش ${filters.material}`
                  : "همه محصولات"}
          </h1>
          {filters.q ? (
            <p className="text-sm text-ink-muted">
              نتایج برای «<span className="font-semibold text-ink">{filters.q}</span>»
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
        {/* Desktop Sticky Sidebar */}
        <aside className="hidden w-64 shrink-0 lg:sticky lg:top-24 lg:block xl:w-72">
          <div className="border-t border-sage-100 pt-4">
            <FilterControls
              filters={filters}
              data={data}
              onUpdate={updateFilters}
              onResetAll={resetAllFilters}
            />
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="min-w-0 flex-1">
          <h2 className="sr-only">فهرست محصولات</h2>
          {/* Top Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sage-100 pb-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-tile border border-sage-200 bg-canvas px-3.5 text-xs font-semibold text-ink transition-colors hover:border-sage-400 lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-sage-700" strokeWidth={1.9} />
                نمایش فیلترها
                {activeChips.length > 0 ? (
                  <span className="tabular-nums text-sage-700">
                    ({toPersianDigits(activeChips.length)})
                  </span>
                ) : null}
              </button>

              <p className="text-sm tabular-nums text-ink-muted">
                <span className="font-semibold text-ink">{formatNumber(data.total)}</span> محصول
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="shop-sort-select" className="text-xs text-ink-muted">
                مرتب‌سازی:
              </label>
              <select
                id="shop-sort-select"
                value={filters.orderby}
                onChange={(event) =>
                  updateFilters({ orderby: event.target.value as ProductOrderBy })
                }
                className="h-10 rounded-tile border border-sage-100 bg-canvas px-3 text-xs font-medium text-ink focus:border-sage-500 focus:outline-none"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active removable filter chips */}
          {activeChips.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 rounded-pill border border-sage-200 bg-sage-50 px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-sage-400"
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3 text-ink-muted" strokeWidth={2} />
                </button>
              ))}
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-2 py-1 text-xs font-medium text-sage-700 underline-offset-4 hover:text-[#5E6E46] hover:underline"
              >
                پاک کردن همه
              </button>
            </div>
          ) : null}

          {/* Product Grid */}
          {loading ? (
            <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="space-y-3">
                  <div className="aspect-[4/5] w-full animate-pulse rounded-[10px] bg-sage-50/70" />
                  <div className="h-3.5 w-3/4 animate-pulse rounded bg-sage-50" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-sage-50" />
                </div>
              ))}
            </div>
          ) : data.hits.length > 0 ? (
            <>
              <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
                {data.hits.map((product, index) => (
                  <ProductCard key={product.id} product={product} priority={index < 4} />
                ))}
              </div>

              {data.totalPages > 1 ? (
                <nav
                  aria-label="صفحه‌بندی محصولات"
                  className="mt-12 flex items-center justify-center gap-2 border-t border-sage-100 pt-8"
                >
                  <button
                    type="button"
                    disabled={data.page <= 1}
                    onClick={() => updateFilters({ page: data.page - 1 }, false)}
                    className="inline-flex h-10 items-center gap-1 rounded-tile border border-sage-100 px-3 text-xs font-medium text-ink transition-colors hover:border-sage-400 disabled:pointer-events-none disabled:opacity-40"
                  >
                    <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                    قبلی
                  </button>

                  {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((pageNum) => {
                    const isCurrent = pageNum === data.page;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => updateFilters({ page: pageNum }, false)}
                        aria-current={isCurrent ? "page" : undefined}
                        className={`grid h-10 w-10 place-items-center rounded-tile border text-xs tabular-nums transition-colors ${
                          isCurrent
                            ? "border-sage-700 bg-sage-700 font-semibold text-canvas"
                            : "border-sage-100 text-ink hover:border-sage-400"
                        }`}
                      >
                        {toPersianDigits(pageNum)}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    disabled={data.page >= data.totalPages}
                    onClick={() => updateFilters({ page: data.page + 1 }, false)}
                    className="inline-flex h-10 items-center gap-1 rounded-tile border border-sage-100 px-3 text-xs font-medium text-ink transition-colors hover:border-sage-400 disabled:pointer-events-none disabled:opacity-40"
                  >
                    بعدی
                    <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </button>
                </nav>
              ) : null}
            </>
          ) : (
            <div className="mt-10 rounded-card border border-sage-100 bg-sage-50/45 px-6 py-14 text-center">
              <p className="text-lg font-bold text-ink">محصولی با این فیلترها پیدا نشد</p>
              <p className="mt-2 text-sm text-ink-muted">
                فیلترهای انتخاب‌شده را تغییر دهید یا همه فیلترها را پاک کنید تا تمام مدل‌ها نمایش
                داده شوند.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-6 inline-flex min-h-11 items-center justify-center rounded-pill bg-sage-700 px-6 py-2.5 text-[15px] font-semibold text-canvas transition-colors hover:bg-[#4C5A38]"
              >
                پاک کردن همه فیلترها
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen ? (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="فیلترهای محصولات"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-ink/25 backdrop-blur-xs"
            />

            <motion.aside
              initial={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
              transition={prefersReducedMotion ? { duration: 0 } : SPRING_TRANSITION}
              className="fixed inset-y-0 start-0 z-10 flex w-[86vw] max-w-sm flex-col border-e border-sage-100 bg-canvas"
            >
              <div className="flex h-16 items-center justify-between border-b border-sage-100 px-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-base font-bold text-ink">فیلترها</span>
                  <span className="text-xs tabular-nums text-ink-muted">
                    ({formatNumber(data.total)} محصول)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="بستن فیلترها"
                  className="grid h-9 w-9 place-items-center rounded-tile text-ink-muted hover:bg-sage-50 hover:text-ink"
                >
                  <X className="h-4.5 w-4.5" strokeWidth={1.8} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4">
                <FilterControls
                  filters={filters}
                  data={data}
                  onUpdate={updateFilters}
                  onResetAll={() => {
                    resetAllFilters();
                    setMobileDrawerOpen(false);
                  }}
                />
              </div>

              <div className="border-t border-sage-100 bg-canvas p-4">
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="min-h-11 w-full rounded-pill bg-sage-700 px-5 py-2.5 text-[15px] font-semibold text-canvas transition-colors hover:bg-[#4C5A38]"
                >
                  مشاهده {formatNumber(data.total)} محصول
                </button>
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
