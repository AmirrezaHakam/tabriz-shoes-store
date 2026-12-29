import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Clock, MapPin, Navigation, Phone, Send } from "lucide-react";
import {
  InstagramIcon,
  TelegramIcon,
  WhatsAppIcon,
} from "@/components/BrandIcons";
import { GrainOverlay } from "@/components/GrainOverlay";
import { StoreMapLoader } from "@/components/StoreMapLoader";
import { StoreStatus } from "@/components/StoreStatus";
import { toPersianDigits } from "@/lib/format";
import {
  buildGoogleDirectionsUrl,
  formatWorkingHours,
  getMapLinks,
  getStoreOpenStatus,
  storeConfig,
  storePolicies,
  type StoreDay,
} from "@/lib/store-config";

export const dynamic = "force-dynamic";

const PAGE_TITLE = "فروشگاه حضوری اصفهان | کیف و کفش تبریز";
const PAGE_DESCRIPTION =
  "نشانی، نقشه، تلفن، تلگرام و ساعات کاری فروشگاه حضوری کیف و کفش تبریز در اصفهان؛ رزرو رایگان ۲۴ ساعته برای پرو حضوری کفش.";

export const metadata: Metadata = {
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/stores" },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    locale: "fa_IR",
    type: "website",
    siteName: storeConfig.name,
  },
};

const SCHEMA_DAY: Record<StoreDay, string> = {
  شنبه: "Saturday",
  یکشنبه: "Sunday",
  دوشنبه: "Monday",
  "سه‌شنبه": "Tuesday",
  چهارشنبه: "Wednesday",
  پنجشنبه: "Thursday",
  جمعه: "Friday",
};

export default function StoresPage() {
  const status = getStoreOpenStatus();
  const mapLinks = getMapLinks();
  const directionsUrl = buildGoogleDirectionsUrl();
  const telephone = `tel:${storeConfig.phone}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ShoeStore",
    name: storeConfig.name,
    description: PAGE_DESCRIPTION,
    url: "/stores",
    phone: storeConfig.phone,
    telephone: storeConfig.phone,
    sameAs: [storeConfig.instagramUrl, storeConfig.telegramUrl],
    currenciesAccepted: "IRR",
    priceRange: "$$",
    address: {
      "@type": "PostalAddress",
      streetAddress: storeConfig.address.line,
      addressLocality: storeConfig.city,
      addressRegion: storeConfig.province,
      addressCountry: storeConfig.country,
      ...(storeConfig.address.postalCode
        ? { postalCode: storeConfig.address.postalCode }
        : {}),
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: storeConfig.coordinates.lat,
      longitude: storeConfig.coordinates.lng,
    },
    hasMap: buildGoogleDirectionsUrl(),
    openingHoursSpecification: storeConfig.workingHours.flatMap((hours) =>
      hours.shifts.map((shift) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: `https://schema.org/${SCHEMA_DAY[hours.day]}`,
        opens: shift.opensAt,
        closes: shift.closesAt,
      })),
    ),
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      {/* 1. Asymmetric 55/45 RTL Split: Store Details & Framed Leaflet Map */}
      <section className="border-b border-sage-100">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
          <nav
            aria-label="مسیر صفحه"
            className="mb-6 flex flex-wrap items-center gap-2 text-xs text-ink-muted"
          >
            <Link href="/" className="transition-colors hover:text-ink">
              خانه
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink">فروشگاه حضوری اصفهان</span>
          </nav>

          <div className="grid gap-10 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:items-start lg:gap-12">
            {/* RTL Start (55%): Editorial Store Details */}
            <div>
              <p className="text-xs font-medium text-sage-700">فروشگاه حضوری · اصفهان</p>
              <h1 className="mt-3 text-balance text-3xl font-extrabold leading-[1.15] tracking-tight text-ink sm:text-4xl lg:text-5xl">
                پرو حضوری، در شعبه اصفهان
              </h1>
              <p className="mt-4 max-w-xl text-pretty text-[15px] leading-7 text-ink-muted">
                پیش از خرید، سایز و راحتی کفش را در فروشگاه ما امتحان کنید. سایز مورد نظر را
                آنلاین رزرو می‌کنیم و تا ۲۴ ساعت در شعبه برای شما نگه می‌داریم.
              </p>

              <StoreStatus initialStatus={status} />

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={storeConfig.telegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[22px] bg-sage-700 px-6 py-2.5 text-[15px] font-semibold text-canvas transition-colors hover:bg-[#4C5A38]"
                >
                  <Send className="h-4 w-4" strokeWidth={1.8} />
                  پشتیبانی و سفارش در تلگرام
                </a>
                <a
                  href={telephone}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[8px] border border-sage-100 bg-canvas px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-sage-400 hover:bg-sage-50/40"
                >
                  <Phone className="h-4 w-4 text-sage-700" strokeWidth={1.8} />
                  {storeConfig.phoneDisplay}
                </a>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[8px] border border-sage-100 bg-canvas px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-sage-400 hover:bg-sage-50/40"
                >
                  <Navigation className="h-4 w-4 text-sage-700" strokeWidth={1.8} />
                  مسیریابی با گوگل مپ
                </a>
              </div>

              <dl className="mt-8 divide-y divide-sage-100 border-y border-sage-100 text-sm">
                <div className="flex items-start justify-between gap-5 py-3.5">
                  <dt className="shrink-0 text-ink-muted">نشانی شعبه</dt>
                  <dd className="inline-flex items-start gap-2 text-end leading-6 text-ink">
                    <MapPin className="mt-1 h-4 w-4 shrink-0 text-sage-700" strokeWidth={1.8} />
                    <span>{storeConfig.address.line}</span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-5 py-3.5">
                  <dt className="text-ink-muted">تلفن ثابت</dt>
                  <dd className="font-medium tabular-nums text-ink">
                    <a href={telephone} className="transition-colors hover:text-sage-700">
                      {storeConfig.phoneDisplay}
                    </a>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-5 py-3.5">
                  <dt className="text-ink-muted">موبایل / واتساپ</dt>
                  <dd className="font-medium tabular-nums text-ink">
                    <a
                      href={storeConfig.whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="transition-colors hover:text-sage-700"
                    >
                      {storeConfig.mobileDisplay}
                    </a>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-5 py-3.5">
                  <dt className="text-ink-muted">ساعت کاری امروز</dt>
                  <dd className="inline-flex items-center gap-2 font-medium tabular-nums text-ink">
                    <Clock className="h-4 w-4 text-sage-700" strokeWidth={1.8} />
                    <span>
                      {status.currentDayFa} · {status.todayHoursFa}
                    </span>
                  </dd>
                </div>
              </dl>
            </div>

            {/* RTL End (45%): Framed Interactive Leaflet Map & Navigation Handoff */}
            <div>
              <StoreMapLoader />

              <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {mapLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[8px] border border-sage-100 bg-canvas px-3.5 text-xs font-medium text-ink transition-colors hover:border-sage-400 hover:bg-sage-50/40"
                  >
                    <span>مسیریابی با {link.label}</span>
                  </a>
                ))}
              </div>

              <p className="mt-3 text-xs leading-6 text-ink-muted">
                نقشه روی OpenStreetMap نمایش داده می‌شود. برای مسیریابی گام‌به‌گام، یکی از
                سرویس‌های نشان، بلد یا گوگل مپ را انتخاب کنید.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Weekly Hours & 24-Hour In-Store Hold Explainer (5/7 Split) */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Weekly Schedule: Clean Hairline Key-Value Rows */}
          <div className="lg:col-span-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-sage-700">برنامه هفتگی</p>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                  ساعات کاری شعبه
                </h2>
              </div>
              <p className="text-xs text-ink-muted">به وقت تهران</p>
            </div>

            <table className="mt-6 w-full border-y border-sage-100 text-sm">
              <caption className="sr-only">
                ساعات کاری هفتگی فروشگاه حضوری {storeConfig.name} در {storeConfig.city}
              </caption>
              <tbody className="divide-y divide-sage-100">
                {storeConfig.workingHours.map((hours) => {
                  const isToday = hours.day === status.currentDayFa;
                  return (
                    <tr
                      key={hours.day}
                      className={isToday ? "bg-sage-50/60" : undefined}
                    >
                      <th
                        scope="row"
                        className={`px-3 py-3.5 text-start ${
                          isToday ? "font-semibold text-ink" : "font-medium text-ink"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          {isToday ? (
                            <span
                              aria-hidden="true"
                              className={`h-2 w-2 rounded-full ${
                                status.isOpen ? "bg-sage-700" : "bg-ink-muted/55"
                              }`}
                            />
                          ) : null}
                          <span>{hours.day}</span>
                          {isToday ? (
                            <span className="text-xs font-medium text-sage-700">
                              · {status.isOpen ? "اکنون باز است" : "اکنون بسته است"}
                            </span>
                          ) : null}
                        </span>
                      </th>
                      <td className="px-3 py-3.5 text-end font-medium tabular-nums text-ink-muted">
                        {formatWorkingHours(hours)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 24-Hour In-Store Try-On Service Band (#E9F5DB with GrainOverlay) */}
          <aside className="relative overflow-hidden rounded-[10px] border border-sage-100 bg-sage-50 p-6 sm:p-8 lg:col-span-7">
            <GrainOverlay />
            <div className="relative z-10 flex h-full flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-sage-700">رزرو بدون پیش‌پرداخت</p>
                <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                  ۲۴ ساعت نگه‌داشتن سایز برای پرو حضوری
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-7 text-ink-muted">
                  از صفحه هر محصول، سایز موجود در شعبه اصفهان را انتخاب کنید و گزینه «رزرو برای
                  پرو حضوری» را بزنید. کد رزرو را هنگام مراجعه به همکاران فروشگاه نشان دهید.
                </p>

                <ul className="mt-6 divide-y divide-sage-100 border-y border-sage-100 text-sm text-ink-muted">
                  <li className="flex items-center justify-between gap-4 py-3">
                    <span className="font-medium text-ink">هزینه رزرو</span>
                    <span>رایگان، بدون نیاز به پیش‌پرداخت</span>
                  </li>
                  <li className="flex items-center justify-between gap-4 py-3">
                    <span className="font-medium text-ink">مدت اعتبار</span>
                    <span className="tabular-nums">{toPersianDigits(24)} ساعت پس از ثبت</span>
                  </li>
                  <li className="flex items-center justify-between gap-4 py-3">
                    <span className="font-medium text-ink">تغییر یا لغو</span>
                    <span>تماس مستقیم با شعبه اصفهان</span>
                  </li>
                </ul>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-5">
                <Link
                  href="/shop"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[22px] bg-sage-700 px-6 py-2.5 text-[15px] font-semibold text-canvas transition-colors hover:bg-[#4C5A38]"
                >
                  <span>انتخاب کفش و رزرو حضوری</span>
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
                </Link>
                <a
                  href={storeConfig.telegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink transition-colors hover:text-sage-700"
                >
                  <Send className="h-4 w-4 text-sage-700" strokeWidth={1.8} />
                  <span>پشتیبانی در تلگرام</span>
                </a>
                <a
                  href={telephone}
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink transition-colors hover:text-sage-700"
                >
                  <Phone className="h-4 w-4 text-sage-700" strokeWidth={1.8} />
                  <span>تماس برای هماهنگی</span>
                </a>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* 3. Shipping, exchange and support policies */}
      <section className="border-t border-sage-100 bg-canvas">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-sage-700">ارسال، تعویض و پشتیبانی</p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              شفاف از لحظه سفارش تا پرو حضوری
            </h2>
            <p className="mt-3 text-sm leading-7 text-ink-muted">
              روش‌های ارسال، هزینه تعویض سایز و راه‌های ارتباط با فروشگاه را از قبل بدانید.
            </p>
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-3 lg:gap-10">
            <article className="border-t border-sage-100 pt-5">
              <h3 className="text-base font-bold text-ink">ارسال و تحویل</h3>
              <p className="mt-2 text-sm leading-7 text-ink-muted">
                {storePolicies.shipping.methods}
              </p>
              <dl className="mt-4 divide-y divide-sage-100 border-y border-sage-100 text-sm">
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-ink-muted">هزینه ارسال</dt>
                  <dd className="font-semibold text-sage-700">{storePolicies.shipping.cost}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-ink-muted">پست</dt>
                  <dd className="text-end font-medium text-ink">{storePolicies.shipping.postal}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-ink-muted">پیک اصفهان</dt>
                  <dd className="text-end font-medium text-ink">{storePolicies.shipping.courier}</dd>
                </div>
              </dl>
              <p className="mt-3 text-xs leading-6 text-ink-muted">{storePolicies.shipping.note}</p>
            </article>

            <article className="relative overflow-hidden rounded-[10px] border border-sage-100 bg-sage-50 p-5 sm:p-6">
              <GrainOverlay />
              <div className="relative z-10">
                <h3 className="text-base font-bold text-ink">تعویض سایز و مرجوعی</h3>
                <ul className="mt-4 divide-y divide-sage-100 border-y border-sage-100 text-sm leading-7 text-ink-muted">
                  <li className="py-3">
                    <span className="font-medium text-ink">تعویض:</span>{" "}
                    {storePolicies.exchange.allowed}
                  </li>
                  <li className="py-3">
                    <span className="font-medium text-ink">هزینه رفت و برگشت:</span>{" "}
                    {storePolicies.exchange.shippingCost}
                  </li>
                  <li className="py-3 font-semibold text-ink">
                    {storePolicies.exchange.noReturn}
                  </li>
                </ul>
                <p className="mt-4 text-xs leading-6 text-ink-muted">
                  رزرو حضوری رایگان است و سایز انتخابی تا{" "}
                  {toPersianDigits(storePolicies.inStoreHoldHours)} ساعت در شعبه اصفهان نگه داشته
                  می‌شود.
                </p>
              </div>
            </article>

            <article className="border-t border-sage-100 pt-5">
              <h3 className="text-base font-bold text-ink">ارتباط با ما</h3>
              <p className="mt-2 text-sm leading-7 text-ink-muted">
                برای سفارش، پیگیری یا هماهنگی تعویض، تلگرام سریع‌ترین راه ارتباط با ماست.
              </p>
              <div className="mt-4 flex flex-col divide-y divide-sage-100 border-y border-sage-100 text-sm">
                <a
                  href={storeConfig.telegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between gap-4 py-3 font-semibold text-sage-700 transition-colors hover:text-[#5E6E46]"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-tile bg-sage-50 text-sage-700 transition-colors group-hover:bg-sage-100">
                      <TelegramIcon className="h-4 w-4" />
                    </span>
                    <span>تلگرام پشتیبانی</span>
                  </span>
                  <span dir="ltr">{storeConfig.telegramHandle}</span>
                </a>
                <a
                  href={storeConfig.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between gap-4 py-3 font-medium text-ink transition-colors hover:text-sage-700"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-tile bg-sage-50 text-sage-700 transition-colors group-hover:bg-sage-100">
                      <WhatsAppIcon className="h-4 w-4" />
                    </span>
                    <span>واتساپ (کانال دوم)</span>
                  </span>
                  <span className="tabular-nums">{storeConfig.mobileDisplay}</span>
                </a>
                <a
                  href={storeConfig.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between gap-4 py-3 font-medium text-ink transition-colors hover:text-sage-700"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-tile bg-sage-50 text-sage-700 transition-colors group-hover:bg-sage-100">
                      <InstagramIcon className="h-4 w-4" />
                    </span>
                    <span>اینستاگرام</span>
                  </span>
                  <span dir="ltr">{storeConfig.instagramHandle}</span>
                </a>
                <a
                  href={telephone}
                  className="group flex items-center justify-between gap-4 py-3 font-medium text-ink transition-colors hover:text-sage-700"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-tile bg-sage-50 text-sage-700 transition-colors group-hover:bg-sage-100">
                      <Phone className="h-4 w-4" strokeWidth={1.8} />
                    </span>
                    <span>تلفن ثابت</span>
                  </span>
                  <span className="tabular-nums">{storeConfig.phoneDisplay}</span>
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
