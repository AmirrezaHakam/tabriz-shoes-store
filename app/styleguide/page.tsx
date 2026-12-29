import type { Metadata } from "next";
import {
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  Footprints,
  Layers,
  MapPin,
  Package,
  Palette,
  Ruler,
  Search,
  Store,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import {
  AUDIENCES,
  SIZE_RANGE_BY_AUDIENCE,
  parseCatalogImages,
  type Audience,
} from "@/lib/catalog";
import { formatIrt, formatNumber, formatPercent, toPersianDigits } from "@/lib/format";
import {
  PRODUCTS_INDEX,
  PRODUCT_FILTERABLE_ATTRIBUTES,
  PRODUCT_SEARCHABLE_ATTRIBUTES,
  PRODUCT_SORTABLE_ATTRIBUTES,
} from "@/lib/meilisearch";
import { prisma } from "@/lib/prisma";
import {
  formatWorkingHours,
  getMapLinks,
  getTodayHours,
  isStoreOpen,
  storeConfig,
} from "@/lib/store-config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "داشبورد تأیید فاز ۱",
  description: "بررسی توکن‌های طراحی، لایه داده و تصویرسازی آفلاین کیف و کفش تبریز.",
};

const DESIGN_TOKENS: Array<{
  token: string;
  label: string;
  hex: string;
  className: string;
  note: string;
}> = [
  { token: "--color-canvas", label: "Canvas", hex: "#FAFBF8", className: "bg-canvas", note: "پس‌زمینه اصلی" },
  { token: "--color-sage-50", label: "Sage 50", hex: "#E9F5DB", className: "bg-sage-50", note: "روشن‌ترین سبز" },
  { token: "--color-sage-100", label: "Sage 100", hex: "#CFE1B9", className: "bg-sage-100", note: "حاشیه و پنل" },
  { token: "--color-sage-200", label: "Sage 200", hex: "#B5C99A", className: "bg-sage-200", note: "انتخاب و تأکید" },
  { token: "--color-sage-400", label: "Sage 400", hex: "#97A97C", className: "bg-sage-400", note: "آیکون ثانویه" },
  { token: "--color-sage-500", label: "Sage 500", hex: "#87986A", className: "bg-sage-500", note: "رنگ برند" },
  { token: "--color-sage-700", label: "Sage 700", hex: "#718355", className: "bg-sage-700", note: "متن تأکیدی" },
  { token: "--color-ink", label: "Ink", hex: "#1F2617", className: "bg-ink", note: "متن اصلی" },
  { token: "--color-ink-muted", label: "Ink muted", hex: "#525C46", className: "bg-ink-muted", note: "متن فرعی" },
];

const RADIUS_TOKENS = [
  { label: "Card", token: "--radius-card", value: "10px", className: "rounded-card" },
  { label: "Pill", token: "--radius-pill", value: "22px", className: "rounded-pill" },
  { label: "Tile", token: "--radius-tile", value: "8px", className: "rounded-tile" },
];

const PREVIEW_SELECTION = [
  { skuCode: "TB-109", colorName: "زیتونی" },
  { skuCode: "TB-103", colorName: "سفید" },
  { skuCode: "TB-113", colorName: "شرابی" },
  { skuCode: "TB-114", colorName: "قهوه‌ای سوخته" },
];

const SYNONYM_PREVIEW = [
  { primary: "صندل", aliases: ["سندل"] },
  { primary: "کتونی", aliases: ["کتانی", "اسنیکرز"] },
  { primary: "اسپورت", aliases: ["اسپرت", "ورزشی"] },
  { primary: "بوت", aliases: ["نیم‌بوت", "چکمه"] },
  { primary: "بچگانه", aliases: ["بچه‌گانه", "کودک"] },
];

type PreviewItem = {
  skuCode: string;
  title: string;
  subtitle: string;
  audience: string;
  category: string;
  priceIrt: number;
  compareAtIrt: number | null;
  inStock: boolean;
  colorName: string;
  hexCode: string;
  image: { src: string; alt: string };
  sizes: number[];
  colorways: Array<{ name: string; hexCode: string }>;
};

type DashboardData = {
  products: number;
  colorways: number;
  variants: number;
  featured: number;
  totalStock: number;
  storeStock: number;
  audienceCounts: Array<{ audience: Audience; count: number }>;
  sizeRange: { min: number | null; max: number | null };
  previews: PreviewItem[];
  databaseError: string | null;
};

async function loadDashboard(): Promise<DashboardData> {
  try {
    const [products, colorways, variants, featured, stock, previewRows, audienceGroups, sizeAgg] =
      await Promise.all([
        prisma.product.count(),
        prisma.colorway.count(),
        prisma.variant.count(),
        prisma.product.count({ where: { featured: true } }),
        prisma.variant.aggregate({ _sum: { stockQty: true, storeStockQty: true } }),
        prisma.product.findMany({
          where: { skuCode: { in: PREVIEW_SELECTION.map((selection) => selection.skuCode) } },
          include: {
            colorways: true,
            variants: { orderBy: { size: "asc" } },
          },
        }),
        prisma.product.groupBy({ by: ["audience"], _count: { _all: true } }),
        prisma.variant.aggregate({ _min: { size: true }, _max: { size: true } }),
      ]);

    const audienceCountMap = new Map(
      audienceGroups.map((group) => [group.audience, group._count._all]),
    );

    const previews: PreviewItem[] = [];

    for (const selection of PREVIEW_SELECTION) {
      const product = previewRows.find((row) => row.skuCode === selection.skuCode);
      if (!product) {
        continue;
      }

      const colorway =
        product.colorways.find((row) => row.name === selection.colorName) ?? product.colorways[0];
      if (!colorway) {
        continue;
      }

      const images = parseCatalogImages(colorway.imagesJson);
      const image = images.find((row) => row.angle === "side") ?? images[0];
      if (!image) {
        continue;
      }

      previews.push({
        skuCode: product.skuCode,
        title: product.title,
        subtitle: product.subtitle,
        audience: product.audience,
        category: product.category,
        priceIrt: product.priceIrt,
        compareAtIrt: product.compareAtIrt,
        inStock: product.inStock,
        colorName: colorway.name,
        hexCode: colorway.hexCode,
        image: { src: image.url, alt: image.alt },
        sizes: [...new Set(product.variants.map((variant) => variant.size))].sort((a, b) => a - b),
        colorways: product.colorways.map((row) => ({ name: row.name, hexCode: row.hexCode })),
      });
    }

    return {
      products,
      colorways,
      variants,
      featured,
      totalStock: stock._sum.stockQty ?? 0,
      storeStock: stock._sum.storeStockQty ?? 0,
      audienceCounts: AUDIENCES.map((audience) => ({
        audience,
        count: audienceCountMap.get(audience) ?? 0,
      })),
      sizeRange: { min: sizeAgg._min.size, max: sizeAgg._max.size },
      previews,
      databaseError: null,
    };
  } catch (error) {
    return {
      products: 0,
      colorways: 0,
      variants: 0,
      featured: 0,
      totalStock: 0,
      storeStock: 0,
      audienceCounts: AUDIENCES.map((audience) => ({ audience, count: 0 })),
      sizeRange: { min: null, max: null },
      previews: [],
      databaseError: error instanceof Error ? error.message : "Unknown database error",
    };
  }
}

function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export default async function StyleguidePage() {
  const data = await loadDashboard();
  const mapLinks = getMapLinks();
  const todayHours = getTodayHours();
  const openNow = isStoreOpen();

  return (
    <div>
      <div className="border-b border-sage-100/80 bg-sage-50/40">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-tile bg-ink text-canvas">
              <Footprints className="h-5 w-5" strokeWidth={1.7} />
            </span>
            <div>
              <p className="text-[10px] font-medium tracking-[0.28em] text-sage-700">
                KIF VA KAFSH-E TABRIZ · STYLEGUIDE
              </p>
              <h1 className="mt-0.5 text-base font-bold sm:text-lg">کارگاه توکن‌ها و کامپوننت‌ها</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-pill border border-sage-200 px-3 py-1 text-xs text-ink-muted sm:inline-flex">
              <MapPin className="h-3.5 w-3.5 text-sage-700" strokeWidth={1.8} />
              اصفهان، ایران
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-sage-100 px-3 py-1 text-xs font-medium text-sage-700">
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.9} />
              فاز ۱ فعال
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-10 px-4 pb-14 pt-8 sm:space-y-14 sm:px-6 sm:pb-20 sm:pt-10 lg:px-8">
        {/* Hero */}
        <section className="grid items-start gap-8 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <p className="text-[10px] font-medium tracking-[0.3em] text-sage-700">
              PHASE 01 — FOUNDATION
            </p>
            <h2 className="mt-3 text-balance text-3xl font-black leading-[1.4] sm:text-4xl">
              داشبورد تأیید زیرساخت
              <span className="text-sage-500">.</span>
            </h2>
            <p className="mt-4 max-w-xl text-pretty text-sm leading-7 text-ink-muted sm:leading-8">
              اسکلت فروشگاه، سیستم طراحی Sage، لایه دادهٔ Prisma و تصویرسازی آفلاین پیش از شروع
              صفحات فروشگاه آماده شده است. این صفحه فقط برای کنترل کیفیت فاز ۱ است و در فازهای بعد
              جای خود را به صفحهٔ اصلی فروشگاه می‌دهد.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {[
                `${formatNumber(data.products)} محصول`,
                `${formatNumber(data.colorways)} رنگ‌بندی`,
                `${formatNumber(data.variants)} واریانت`,
                "RTL + Vazirmatn",
              ].map((chip) => (
                <span
                  key={chip}
                  className="rounded-pill border border-sage-100 bg-white/60 px-3 py-1.5 text-xs text-ink-muted"
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-card border border-sage-200/70 bg-sage-50/60 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="grid h-7 w-7 place-items-center rounded-tile bg-white/70 text-sage-700">
                <Store className="h-3.5 w-3.5" strokeWidth={1.8} />
              </span>
              وضعیت فروشگاه
            </div>

            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">امروز</dt>
                <dd className="font-medium">{todayHours.day}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">ساعات کاری</dt>
                <dd className="font-medium">{formatWorkingHours(todayHours)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">وضعیت</dt>
                <dd
                  className={cx(
                    "inline-flex items-center gap-1.5 font-medium",
                    openNow ? "text-sage-700" : "text-ink-muted",
                  )}
                >
                  <span
                    className={cx(
                      "h-1.5 w-1.5 rounded-full",
                      openNow ? "bg-sage-500" : "bg-sage-200",
                    )}
                  />
                  {openNow ? "باز است" : "بسته است"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">مختصات</dt>
                <dd dir="ltr" className="font-mono text-[10.5px] text-ink-muted">
                  {storeConfig.coordinates.lat}, {storeConfig.coordinates.lng}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-sage-200/60 pt-4">
              {mapLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-pill border border-sage-200/80 bg-white/60 px-3.5 text-[11px] text-ink-muted transition-colors hover:border-sage-400 hover:text-ink"
                >
                  {link.label}
                  <ExternalLink className="h-3 w-3" strokeWidth={2} />
                </a>
              ))}
            </div>
          </div>
        </section>

        {data.databaseError ? (
          <div className="rounded-card border border-sage-200 bg-sage-50 p-4 text-sm leading-7">
            <p className="font-semibold">دیتابیس SQLite هنوز آماده نیست.</p>
            <p className="mt-1 text-xs text-ink-muted">
              برای فعال شدن شمارنده‌ها این دو دستور را اجرا کنید:
            </p>
            <pre
              dir="ltr"
              className="mt-3 overflow-x-auto rounded-tile bg-ink px-4 py-3 text-[11px] text-sage-50"
            >
              {"npx prisma migrate dev --name init\nnpm run db:seed"}
            </pre>
            <p className="mt-2 text-[10px] text-ink-muted" dir="ltr">
              {data.databaseError}
            </p>
          </div>
        ) : null}

        {/* 01 — Design tokens */}
        <section>
          <SectionHeading
            step="DESIGN SYSTEM"
            title="توکن‌های طراحی Sage"
            description="رنگ‌ها، شعاع‌ها و تایپوگرافی فارسی به‌صورت متمرکز در globals.css تعریف شده‌اند؛ تمام کلاس‌های Tailwind از همین توکن‌ها ساخته می‌شوند."
            icon={Palette}
          />

          <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-9">
            {DESIGN_TOKENS.map((token) => (
              <div
                key={token.token}
                className="flex h-full flex-col overflow-hidden rounded-card border border-sage-100 bg-white/70"
              >
                <div
                  className={cx(
                    "h-14 w-full ring-1 ring-inset ring-sage-100 sm:h-16",
                    token.className,
                  )}
                />
                <div className="p-2.5 sm:p-3">
                  <p className="text-right text-[11px] font-semibold" dir="ltr">
                    {token.label}
                  </p>
                  <p
                    className="mt-0.5 text-right font-mono text-[10px] text-ink-muted"
                    dir="ltr"
                  >
                    {token.hex}
                  </p>
                  <p className="mt-1 text-[10.5px] leading-4 text-ink-muted">{token.note}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <div className="rounded-card border border-sage-100 bg-white/60 p-5">
              <h3 className="text-[15px] font-semibold">شعاع گوشه‌ها</h3>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {RADIUS_TOKENS.map((radius) => (
                  <div key={radius.token} className="text-center">
                    <div
                      className={cx(
                        "h-16 border border-sage-200 bg-sage-50",
                        radius.className,
                      )}
                    />
                    <p className="mt-2 text-[11px] font-medium">{radius.label}</p>
                    <p className="font-mono text-[10.5px] text-ink-muted" dir="ltr">
                      {radius.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-card border border-sage-100 bg-white/60 p-5">
              <div className="flex items-baseline justify-between">
                <h3 className="text-[15px] font-semibold">تایپوگرافی Vazirmatn</h3>
                <span className="font-mono text-[10.5px] text-ink-muted" dir="ltr">
                  next/font/google
                </span>
              </div>
              <p className="mt-4 text-balance text-2xl font-black leading-relaxed">
                کیف و کفش تبریز، از اصفهان
              </p>
              <p className="mt-1 text-sm font-medium text-ink-muted">
                کفش چرم طبیعی برای روزهای طولانی
              </p>
              <p className="mt-3 text-xs text-ink-muted">
                اعداد فارسی: ۰۱۲۳۴۵۶۷۸۹ — نمونه قیمت:{" "}
                <span className="font-semibold text-ink">{formatIrt(3450000)}</span>
              </p>
            </div>
          </div>
        </section>

        {/* 02 — Data layer */}
        <section>
          <SectionHeading
            step="DATA LAYER"
            title="شمارندهٔ زندهٔ کاتالوگ"
            description="اعداد زیر مستقیماً از SQLite و مدل‌های Prisma خوانده می‌شوند. کاتالوگ جایگزین ۲۴ محصول، ۵۷ رنگ‌بندی و ۴۱۰ واریانت سایز دارد."
            icon={Database}
          />

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              icon={Package}
              label="محصولات"
              value={formatNumber(data.products)}
              hint={`${formatNumber(data.featured)} محصول ویژه`}
            />
            <StatCard
              icon={Ruler}
              label="واریانت‌ها"
              value={formatNumber(data.variants)}
              hint={
                data.sizeRange.min !== null && data.sizeRange.max !== null
                  ? `سایز ${toPersianDigits(data.sizeRange.min)} تا ${toPersianDigits(data.sizeRange.max)}`
                  : "سایز ۲۶ تا ۴۵"
              }
            />
            <StatCard
              icon={Palette}
              label="رنگ‌بندی‌ها"
              value={formatNumber(data.colorways)}
              hint="۲ تا ۳ رنگ برای هر محصول"
            />
            <StatCard
              icon={Layers}
              label="موجودی حضوری"
              value={formatNumber(data.storeStock)}
              hint={`از ${formatNumber(data.totalStock)} جفت کل`}
            />
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-[1.15fr_1fr]">
            <div className="rounded-card border border-sage-200/60 bg-sage-50/50 p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[15px] font-semibold">پوشش مخاطب و سایز</h3>
                <span className="rounded-pill bg-white/70 px-2.5 py-1 font-mono text-[10px] text-sage-700">
                  SQLite · dev.db
                </span>
              </div>
              <div className="mt-2 divide-y divide-sage-100/80">
                {data.audienceCounts.map((row) => {
                  const [min, max] = SIZE_RANGE_BY_AUDIENCE[row.audience];
                  return (
                    <div key={row.audience} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex items-center gap-2 text-[13px] font-medium">
                        <span className="h-2 w-2 rounded-full bg-sage-500" />
                        {row.audience}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-ink-muted">
                        <span>{formatNumber(row.count)} محصول</span>
                        <span className="rounded-pill border border-sage-100 px-2 py-0.5 text-[11px]">
                          سایز {toPersianDigits(min)}–{toPersianDigits(max)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-card bg-ink p-5 text-canvas">
              <p className="text-[10px] font-medium tracking-[0.24em] text-sage-200">
                SEED PIPELINE
              </p>
              <h3 className="mt-2 text-[15px] font-semibold">دادهٔ جایگزین، بدون وابستگی به UI</h3>
              <p className="mt-2 text-xs leading-6 text-sage-100/80">
                نام‌ها، قیمت‌ها و تصاویر همهٔ محصولات از <code>data/catalog.json</code> خوانده
                می‌شوند. شناسه‌های تصویر از الگوی{" "}
                <code className="text-sage-50">placeholder://sneaker/side</code> استفاده می‌کنند و
                با جایگزینی آدرس واقعی، همان کامپوننت به <code>next/image</code> سوییچ می‌کند.
              </p>
              <pre
                dir="ltr"
                className="mt-4 overflow-x-auto rounded-tile border border-white/10 bg-black/20 px-3 py-2.5 text-[11px] leading-6 text-sage-50"
              >
                {"npm run db:seed\nnpm run search:sync"}
              </pre>
            </div>
          </div>
        </section>

        {/* 03 — ProductImage preview */}
        <section>
          <SectionHeading
            step="OFFLINE STUDIO"
            title="پیش‌نمایش کارت محصول"
            description="چهار کارت از دسته‌های مختلف با رنگ‌بندی‌های متفاوت؛ تصویرها SVG درون‌خطی هستند، اما همان قرارداد کامپوننت بعداً عکس‌های واقعی را بدون تغییر UI نمایش می‌دهد."
            icon={Search}
          />

          {data.previews.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
              {data.previews.map((item) => (
                <PreviewCard key={item.skuCode} item={item} />
              ))}
            </div>
          ) : (
            <div className="rounded-card border border-dashed border-sage-200 bg-white/40 p-8 text-center text-sm text-ink-muted">
              پس از اجرای <code className="font-mono text-xs">npm run db:seed</code> کارت‌های
              محصول اینجا نمایش داده می‌شوند.
            </div>
          )}
        </section>

        {/* 04 — Search & store config */}
        <section>
          <SectionHeading
            step="SEARCH & CONFIG"
            title="جستجو و پیکربندی فروشگاه"
            description="تنظیمات ایندکس Meilisearch و متادیتای فروشگاه اصفهان به‌صورت متمرکز و آمادهٔ فازهای بعدی نگهداری می‌شوند."
            icon={Search}
          />

          <div className="grid gap-3 lg:grid-cols-2">
            <div className="rounded-card border border-sage-100 bg-white/60 p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-tile bg-sage-50 text-sage-700">
                    <Search className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                  <div>
                    <h3 className="text-[15px] font-semibold">Meilisearch</h3>
                    <p className="font-mono text-[10.5px] text-ink-muted" dir="ltr">
                      index: {PRODUCTS_INDEX}
                    </p>
                  </div>
                </div>
                <span className="rounded-pill bg-sage-100 px-2.5 py-1 text-[11px] font-medium text-sage-700">
                  آمادهٔ sync
                </span>
              </div>

              <dl className="mt-4 space-y-3 text-xs" dir="ltr">
                <div>
                  <dt className="mb-1 text-left font-medium">Searchable</dt>
                  <dd className="rounded-tile bg-canvas/80 px-2.5 py-2 text-left font-mono text-[11px] leading-5 text-ink-muted">
                    {PRODUCT_SEARCHABLE_ATTRIBUTES.join(", ")}
                  </dd>
                </div>
                <div>
                  <dt className="mb-1 text-left font-medium">Filterable</dt>
                  <dd className="rounded-tile bg-canvas/80 px-2.5 py-2 text-left font-mono text-[11px] leading-5 text-ink-muted">
                    {PRODUCT_FILTERABLE_ATTRIBUTES.join(", ")}
                  </dd>
                </div>
                <div>
                  <dt className="mb-1 text-left font-medium">Sortable</dt>
                  <dd className="rounded-tile bg-canvas/80 px-2.5 py-2 text-left font-mono text-[11px] leading-5 text-ink-muted">
                    {PRODUCT_SORTABLE_ATTRIBUTES.join(", ")}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 border-t border-sage-100/80 pt-3">
                <p className="text-xs font-medium">مترادف‌ها</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SYNONYM_PREVIEW.map((group) => (
                    <span
                      key={group.primary}
                      className="rounded-pill border border-sage-100 bg-canvas px-2.5 py-1.5 text-[11px] text-ink-muted"
                    >
                      {group.primary} ↔ {group.aliases.join("، ")}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-card border border-sage-100 bg-white/60 p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-tile bg-sage-50 text-sage-700">
                    <Clock className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                  <div>
                    <h3 className="text-[15px] font-semibold">ساعات کاری</h3>
                    <p className="text-[10.5px] text-ink-muted">منطقهٔ زمانی {storeConfig.timezone}</p>
                  </div>
                </div>
                <span
                  className={cx(
                    "rounded-pill px-2.5 py-1 text-[11px] font-medium",
                    openNow ? "bg-sage-100 text-sage-700" : "bg-sage-50 text-ink-muted",
                  )}
                >
                  {openNow ? "اکنون باز است" : "اکنون بسته است"}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                {storeConfig.workingHours.map((hours) => (
                  <div
                    key={hours.day}
                    className={cx(
                      "flex items-center justify-between gap-2 rounded-tile px-2 py-1",
                      hours.day === todayHours.day && "bg-sage-50 font-medium",
                    )}
                  >
                    <span className="text-ink-muted">{hours.day}</span>
                    <span>{formatWorkingHours(hours)}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 border-t border-sage-100/80 pt-3">
                <p className="text-xs font-medium">آدرس فروشگاه</p>
                <p className="mt-1 text-xs leading-6 text-ink-muted">{storeConfig.address.line}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {mapLinks.map((link) => (
                    <a
                      key={link.id}
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-pill bg-sage-50 px-3.5 text-[11px] text-sage-700 transition-colors hover:bg-sage-100"
                    >
                      مسیریابی با {link.label}
                      <ExternalLink className="h-3 w-3" strokeWidth={2} />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="border-t border-sage-100/80">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-[11px] text-ink-muted sm:px-6 lg:px-8">
          <p>کیف و کفش تبریز — اصفهان · کارگاه سیستم طراحی</p>
          <p className="font-mono" dir="ltr">
            Next.js 16 · Prisma 6 · SQLite · Tailwind 4 · Meilisearch
          </p>
        </div>
      </div>
    </div>
  );
}

function SectionHeading({
  step,
  title,
  description,
  icon: Icon,
}: {
  step: string;
  title: string;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <div className="mb-4 flex items-start gap-3 sm:mb-5">
      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-tile bg-sage-100 text-sage-700">
        <Icon className="h-4 w-4" strokeWidth={1.8} />
      </span>
      <div>
        <p className="text-[10px] font-medium tracking-[0.24em] text-sage-700">PHASE 01 · {step}</p>
        <h2 className="mt-1 text-xl font-bold sm:text-2xl">{title}</h2>
        <p className="mt-1 max-w-2xl text-pretty text-[13px] leading-6 text-ink-muted sm:leading-7">
          {description}
        </p>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-card border border-sage-100 bg-white/60 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-ink-muted">{label}</p>
        <span className="grid h-7 w-7 place-items-center rounded-tile bg-sage-50 text-sage-700">
          <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-2 text-[26px] font-black leading-none tracking-tight">{value}</p>
      <p className="mt-1.5 text-[11px] text-ink-muted">{hint}</p>
    </div>
  );
}

function PreviewCard({ item }: { item: PreviewItem }) {
  const discount = item.compareAtIrt
    ? formatPercent(1 - item.priceIrt / item.compareAtIrt)
    : null;

  return (
    <article className="flex flex-col overflow-hidden rounded-card border border-sage-100 bg-white/70 transition-colors hover:border-sage-200">
      <div className="relative">
        <ProductImage
          src={item.image.src}
          alt={item.image.alt}
          hexCode={item.hexCode}
          category={item.category}
          className="rounded-none"
        />
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="rounded-pill bg-canvas/90 px-2.5 py-1 text-[11px] font-medium text-ink backdrop-blur">
            {item.category}
          </span>
          <span className="rounded-pill bg-sage-500/90 px-2.5 py-1 text-[11px] font-medium text-canvas backdrop-blur">
            {item.audience}
          </span>
        </div>
        {!item.inStock ? (
          <span className="absolute bottom-3 right-3 rounded-pill bg-ink/85 px-2.5 py-1 text-[11px] text-canvas">
            ناموجود
          </span>
        ) : discount ? (
          <span className="absolute bottom-3 left-3 rounded-pill bg-ink/85 px-2.5 py-1 text-[11px] font-medium text-canvas backdrop-blur">
            {discount} تخفیف
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <div className="flex min-w-0 items-center justify-between gap-2">
            <p className="shrink-0 font-mono text-[10px] tracking-wider text-sage-700" dir="ltr">
              {item.skuCode}
            </p>
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-[10.5px] text-ink-muted">{item.colorName}</span>
              <div className="flex shrink-0 items-center gap-1.5" aria-label="رنگ‌بندی‌ها">
                {item.colorways.map((colorway) => (
                  <span
                    key={colorway.name}
                    title={colorway.name}
                    className={cx(
                      "h-3.5 w-3.5 rounded-full border",
                      colorway.name === item.colorName
                        ? "border-canvas ring-2 ring-sage-500 ring-offset-1 ring-offset-canvas"
                        : "border-sage-200",
                    )}
                    style={{ backgroundColor: colorway.hexCode }}
                  />
                ))}
              </div>
            </div>
          </div>
          <h3 className="mt-1.5 text-sm font-semibold leading-6">{item.title}</h3>
          <p className="mt-1 text-pretty text-[11px] leading-5 text-ink-muted">{item.subtitle}</p>
        </div>

        <div className="mt-auto space-y-3">
          <div className="flex flex-wrap gap-1">
            {item.sizes.map((size) => (
              <span
                key={size}
                className="rounded-md border border-sage-100 bg-canvas px-2 py-0.5 text-[10px] text-ink-muted"
              >
                {toPersianDigits(size)}
              </span>
            ))}
          </div>

          <div className="flex items-end justify-between gap-2 border-t border-sage-100/80 pt-3">
            <div>
              <p className="text-sm font-bold">{formatIrt(item.priceIrt)}</p>
              {item.compareAtIrt ? (
                <p className="mt-0.5 text-[11px] text-ink-muted line-through">
                  {formatIrt(item.compareAtIrt)}
                </p>
              ) : (
                <p className="mt-0.5 text-[11px] text-ink-muted">قیمت فروشگاه</p>
              )}
            </div>
            <span
              className={cx(
                "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-[10.5px] font-medium",
                item.inStock ? "bg-sage-50 text-sage-700" : "bg-sage-100 text-ink-muted",
              )}
            >
              <span
                className={cx(
                  "h-1.5 w-1.5 rounded-full",
                  item.inStock ? "bg-sage-500" : "bg-sage-400",
                )}
              />
              {item.inStock ? "موجود" : "ناموجود"}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
