import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CuratedCollectionStrip } from "@/components/CuratedCollectionStrip";
import { GrainOverlay } from "@/components/GrainOverlay";
import { HomeHeroShowcase } from "@/components/HomeHeroShowcase";
import { ProductImage } from "@/components/ProductImage";
import { formatNumber, toPersianDigits } from "@/lib/format";
import { searchProducts } from "@/lib/product-search";
import {
  formatWorkingHours,
  getMapLinks,
  getTodayHours,
  isStoreOpen,
  storeConfig,
} from "@/lib/store-config";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const catalog = await searchProducts({ limit: 48, orderby: "popular" });
  const products = catalog.hits;

  const heroProduct =
    products.find((item) => item.skuCode === "TB-109") ??
    products.find((item) => item.skuCode === "TB-101") ??
    products[0];

  const leatherFeature = products.find((item) => item.skuCode === "TB-105") ?? products[0];
  const menFeature = products.find((item) => item.skuCode === "TB-101") ?? products[0];
  const womenFeature = products.find((item) => item.skuCode === "TB-113") ?? products[0];
  const kidsFeature = products.find((item) => item.skuCode === "TB-117") ?? products[0];
  const bootFeature = products.find((item) => item.skuCode === "TB-106") ?? products[0];
  const sandalFeature = products.find((item) => item.skuCode === "TB-115") ?? products[0];

  const todayHours = getTodayHours();
  const openNow = isStoreOpen();
  const mapLinks = getMapLinks();

  const leatherCount =
    catalog.facets.materials.find((item) => item.value === "چرم طبیعی")?.count ?? 0;
  const menCount = catalog.facets.audiences.find((item) => item.value === "مردانه")?.count ?? 0;
  const womenCount = catalog.facets.audiences.find((item) => item.value === "زنانه")?.count ?? 0;
  const kidsCount = catalog.facets.audiences.find((item) => item.value === "بچگانه")?.count ?? 0;

  return (
    <div>
      {/* 1. Asymmetric Hero (60/40 RTL Split) */}
      <section className="border-b border-sage-100">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          {/* RTL Start (Right): 60% */}
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-sage-700">
              کیف و کفش تبریز · عرضه حضوری در اصفهان
            </p>
            <h1 className="mt-4 text-balance text-4xl font-extrabold leading-[1.15] tracking-tight text-ink lg:text-6xl">
              اصالت چرم تبریز، در قلب اصفهان
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-[15px] leading-7 text-ink-muted">
              کیف و کفش‌های چرم طبیعی، روزمره و مجلسی با قالب استاندارد و دوخت ماندگار؛ امکان خرید
              آنلاین با ارسال سراسری و تست حضوری سایز در شعبه اصفهان.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <Link
                href="/shop"
                className="inline-flex min-h-12 items-center justify-center rounded-pill bg-sage-700 px-7 py-3 text-[15px] font-semibold text-canvas transition-colors hover:bg-[#4C5A38]"
              >
                مشاهده کلکسیون
              </Link>
              <Link
                href="/stores"
                className="inline-flex min-h-12 items-center gap-2 text-[15px] font-medium text-ink transition-colors hover:text-sage-700"
              >
                بازدید از فروشگاه حضوری
                <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
              </Link>
            </div>
          </div>

          {/* RTL End (Left): 40% */}
          <div className="lg:col-span-5">
            {heroProduct ? <HomeHeroShowcase product={heroProduct} /> : null}
          </div>
        </div>
      </section>

      {/* 2. Unequal Editorial Bento Showcase */}
      <section className="border-b border-sage-100 bg-canvas">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="mb-8 flex items-end justify-between gap-4 border-b border-sage-100 pb-4">
            <div>
              <p className="text-xs font-medium text-sage-700">دسته‌بندی‌ها</p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                مسیرهای انتخاب شما
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-sage-700 transition-colors hover:text-[#5E6E46]"
            >
              همه مدل‌ها
              <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
            </Link>
          </div>

          <div className="grid gap-4 lg:grid-cols-12 lg:grid-rows-2">
            {/* Tall Leather Feature Card spanning 2 rows */}
            <Link
              href="/shop?material=چرم طبیعی"
              className="group relative flex flex-col justify-between overflow-hidden rounded-card border border-sage-100 bg-sage-50 p-6 transition-colors hover:border-sage-400 lg:col-span-5 lg:row-span-2 lg:p-8"
            >
              <GrainOverlay />
              <div className="relative z-10 flex items-baseline justify-between gap-3 border-b border-sage-100 pb-3">
                <span className="text-xs font-medium text-sage-700">سری ویژه</span>
                <span className="text-xs tabular-nums text-ink-muted">
                  {formatNumber(leatherCount)} مدل
                </span>
              </div>

              <div className="relative z-10 my-6 flex-1">
                {leatherFeature ? (
                  <ProductImage
                    src={
                      leatherFeature.colorways[0]?.images[0]?.url ??
                      "placeholder://oxford/side"
                    }
                    alt={leatherFeature.title}
                    hexCode={leatherFeature.colorways[0]?.hexCode}
                    category={leatherFeature.category}
                    bare
                    className="h-full min-h-48 w-full !aspect-auto transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : null}
              </div>

              <div className="relative z-10">
                <h3 className="text-2xl font-extrabold text-ink">چرم طبیعی تبریز</h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-ink-muted">
                  چرم گاوی دباغی‌شده با دوخت دقیق و آستر تنفس‌پذیر برای استفاده طولانی.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-sage-700">
                  مشاهده مدل‌های چرم طبیعی
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
                </span>
              </div>
            </Link>

            {/* Men */}
            <Link
              href="/shop?audience=مردانه"
              className="group flex flex-col justify-between overflow-hidden rounded-card border border-sage-100 bg-sage-50/45 p-6 transition-colors hover:border-sage-400 lg:col-span-4"
            >
              <div className="flex items-baseline justify-between gap-2 border-b border-sage-100 pb-2.5">
                <h3 className="text-lg font-bold text-ink">مردانه</h3>
                <span className="text-xs tabular-nums text-ink-muted">
                  {formatNumber(menCount)} مدل · سایز {toPersianDigits(40)} تا{" "}
                  {toPersianDigits(45)}
                </span>
              </div>
              <div className="my-3">
                {menFeature ? (
                  <ProductImage
                    src={menFeature.colorways[0]?.images[0]?.url ?? "placeholder://sneaker/side"}
                    alt="کفش مردانه"
                    hexCode={menFeature.colorways[0]?.hexCode}
                    category={menFeature.category}
                    bare
                    className="h-36 w-full !aspect-auto transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : null}
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-700">
                کلکسیون مردانه
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
              </span>
            </Link>

            {/* Women */}
            <Link
              href="/shop?audience=زنانه"
              className="group flex flex-col justify-between overflow-hidden rounded-card border border-sage-100 bg-canvas p-6 transition-colors hover:border-sage-400 lg:col-span-3"
            >
              <div className="flex items-baseline justify-between gap-2 border-b border-sage-100 pb-2.5">
                <h3 className="text-lg font-bold text-ink">زنانه</h3>
                <span className="text-xs tabular-nums text-ink-muted">
                  {formatNumber(womenCount)} مدل
                </span>
              </div>
              <div className="my-3">
                {womenFeature ? (
                  <ProductImage
                    src={womenFeature.colorways[0]?.images[0]?.url ?? "placeholder://oxford/side"}
                    alt="کفش زنانه"
                    hexCode={womenFeature.colorways[0]?.hexCode}
                    category={womenFeature.category}
                    bare
                    className="h-36 w-full !aspect-auto transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : null}
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-700">
                سایز {toPersianDigits(36)} تا {toPersianDigits(41)}
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
              </span>
            </Link>

            {/* Kids Wide Strip */}
            <Link
              href="/shop?audience=بچگانه"
              className="group flex flex-col justify-between overflow-hidden rounded-card border border-sage-100 bg-canvas p-6 transition-colors hover:border-sage-400 sm:flex-row sm:items-center lg:col-span-3"
            >
              <div className="space-y-1.5">
                <p className="text-xs tabular-nums text-ink-muted">
                  {formatNumber(kidsCount)} مدل · سایز {toPersianDigits(26)}–
                  {toPersianDigits(35)}
                </p>
                <h3 className="text-lg font-bold text-ink">بچگانه</h3>
                <p className="text-xs leading-5 text-ink-muted">سبک، انعطاف‌پذیر و روزمره</p>
                <span className="inline-flex items-center gap-1 pt-2 text-xs font-semibold text-sage-700">
                  مشاهده
                  <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
                </span>
              </div>
              <div className="mt-4 w-32 shrink-0 sm:mt-0">
                {kidsFeature ? (
                  <ProductImage
                    src={kidsFeature.colorways[0]?.images[0]?.url ?? "placeholder://sneaker/side"}
                    alt="کفش بچگانه"
                    hexCode={kidsFeature.colorways[0]?.hexCode}
                    category={kidsFeature.category}
                    bare
                    className="h-28 w-full !aspect-auto transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : null}
              </div>
            </Link>

            {/* Boots & Sandals Horizontal Strip */}
            <div className="flex flex-col justify-between overflow-hidden rounded-card border border-sage-100 bg-sage-50/45 p-6 sm:flex-row sm:items-center lg:col-span-4">
              <div className="space-y-2">
                <p className="text-xs text-ink-muted">فصل سرد و گرم</p>
                <h3 className="text-lg font-bold text-ink">بوت و صندل</h3>
                <p className="max-w-xs text-xs leading-5 text-ink-muted">
                  بوت‌های زمستانه چرم و جیر در کنار صندل‌های سبک تابستانی.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-semibold text-sage-700">
                  <Link
                    href="/shop?category=بوت"
                    className="inline-flex items-center gap-1 hover:text-[#5E6E46]"
                  >
                    بوت و نیم‌بوت
                    <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </Link>
                  <Link
                    href="/shop?category=صندل"
                    className="inline-flex items-center gap-1 hover:text-[#5E6E46]"
                  >
                    صندل چرمی
                    <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </Link>
                </div>
              </div>

              <div className="mt-4 grid w-full max-w-[180px] grid-cols-2 gap-2 sm:mt-0">
                {bootFeature ? (
                  <Link href="/shop?category=بوت" aria-label="بوت">
                    <ProductImage
                      src={bootFeature.colorways[0]?.images[0]?.url ?? "placeholder://boot/side"}
                      alt="بوت"
                      hexCode={bootFeature.colorways[0]?.hexCode}
                      category={bootFeature.category}
                      bare
                      className="h-24 w-full !aspect-auto"
                    />
                  </Link>
                ) : null}
                {sandalFeature ? (
                  <Link href="/shop?category=صندل" aria-label="صندل">
                    <ProductImage
                      src={
                        sandalFeature.colorways[0]?.images[0]?.url ??
                        "placeholder://sandal/side"
                      }
                      alt="صندل"
                      hexCode={sandalFeature.colorways[0]?.hexCode}
                      category={sandalFeature.category}
                      bare
                      className="h-24 w-full !aspect-auto"
                    />
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Curated Collection Strip */}
      <CuratedCollectionStrip products={products} />

      {/* 4. Isfahan Showroom Band */}
      <section className="relative overflow-hidden border-t border-sage-100 bg-sage-50">
        <GrainOverlay />
        <div className="relative z-10 mx-auto grid max-w-7xl items-start gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-6">
            <p className="text-xs font-medium text-sage-700">شعبه کاوه · اصفهان</p>
            <h2 className="mt-2 text-2xl font-extrabold leading-snug tracking-tight text-ink sm:text-4xl">
              تست سایز و تجربه حضوری در اصفهان
            </h2>
            <p className="mt-4 max-w-lg text-[15px] leading-7 text-ink-muted">
              پیش از خرید یا پس از انتخاب مدل در وب‌سایت، می‌توانید کیفیت چرم و راحتی قالب
              را از نزدیک در فروشگاه خیابان کاوه بررسی کنید و سایز دقیق را پرو بزنید.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-5">
              <Link
                href="/stores"
                className="inline-flex min-h-11 items-center justify-center rounded-pill bg-sage-700 px-6 py-2.5 text-[15px] font-semibold text-canvas transition-colors hover:bg-[#4C5A38]"
              >
                اطلاعات فروشگاه و نقشه
              </Link>
              <Link
                href="/shop?in_stock=true"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-sage-700"
              >
                مشاهده کالاهای آماده ارسال
                <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <dl className="divide-y divide-sage-100 border-y border-sage-100 text-sm">
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="text-ink-muted">وضعیت امروز ({todayHours.day})</dt>
                <dd className="font-semibold text-sage-700">
                  {openNow ? "باز برای مراجعه حضوری" : "اکنون بسته است"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="text-ink-muted">ساعات کاری امروز</dt>
                <dd className="font-medium tabular-nums text-ink">
                  {formatWorkingHours(todayHours)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3.5">
                <dt className="shrink-0 text-ink-muted">نشانی شعبه</dt>
                <dd className="text-end font-medium text-ink">{storeConfig.address.line}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="text-ink-muted">شماره تماس</dt>
                <dd className="font-medium tabular-nums text-ink">
                  <a href={`tel:${storeConfig.phone}`} className="hover:text-sage-700">
                    {storeConfig.phoneDisplay}
                  </a>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="text-ink-muted">پشتیبانی و سفارش</dt>
                <dd className="font-medium text-ink">
                  <a
                    href={storeConfig.telegramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sage-700 underline-offset-4 hover:text-[#5E6E46] hover:underline"
                  >
                    تلگرام {storeConfig.telegramHandle}
                  </a>
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                <dt className="text-ink-muted">مسیریابی سریع</dt>
                <dd className="flex flex-wrap items-center gap-4">
                  {mapLinks.map((link) => (
                    <a
                      key={link.id}
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-sage-700 underline-offset-4 hover:text-[#5E6E46] hover:underline"
                    >
                      {link.label}
                    </a>
                  ))}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
}
