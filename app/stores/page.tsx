import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Clock, MapPin, Navigation, Phone } from "lucide-react";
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
  type StoreDay,
} from "@/lib/store-config";

export const dynamic = "force-dynamic";

const PAGE_TITLE = "فروشگاه حضوری اصفهان | کفش تبریز";
const PAGE_DESCRIPTION =
  "نشانی، نقشه، تلفن و ساعات کاری فروشگاه حضوری کفش تبریز در اصفهان؛ رزرو رایگان ۲۴ ساعته برای پرو حضوری کفش.";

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
    telephone: storeConfig.phone,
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
    openingHoursSpecification: storeConfig.workingHours
      .filter((hours) => hours.opensAt !== null && hours.closesAt !== null)
      .map((hours) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: `https://schema.org/${SCHEMA_DAY[hours.day]}`,
        opens: hours.opensAt,
        closes: hours.closesAt,
      })),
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
                  href={telephone}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[22px] bg-sage-700 px-6 py-2.5 text-[15px] font-semibold text-canvas transition-colors hover:bg-[#4C5A38]"
                >
                  <Phone className="h-4 w-4" strokeWidth={1.8} />
                  تماس با فروشگاه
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
                  <dt className="text-ink-muted">شماره تماس</dt>
                  <dd dir="ltr" className="font-medium tabular-nums text-ink">
                    <a href={telephone} className="transition-colors hover:text-sage-700">
                      {toPersianDigits(storeConfig.phone)}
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
    </div>
  );
}
