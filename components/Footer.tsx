import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { InstagramIcon, TelegramIcon, WhatsAppIcon } from "@/components/BrandIcons";
import {
  formatWorkingHours,
  getMapLinks,
  getTodayHours,
  isStoreOpen,
  storeConfig,
} from "@/lib/store-config";

const CATEGORY_LINKS = [
  { label: "کفش مردانه", href: "/shop?audience=مردانه" },
  { label: "کفش زنانه", href: "/shop?audience=زنانه" },
  { label: "کفش بچگانه", href: "/shop?audience=بچگانه" },
  { label: "چرم طبیعی تبریز", href: "/shop?material=چرم طبیعی" },
  { label: "بوت و نیم‌بوت", href: "/shop?category=بوت" },
  { label: "صندل تابستانه", href: "/shop?category=صندل" },
  { label: "همه محصولات", href: "/shop" },
] as const;

const CARE_LINKS = [
  { label: "بازدید از فروشگاه اصفهان", href: "/stores" },
  { label: "مشاهده کالاهای موجود", href: "/shop?in_stock=true" },
  { label: "کلکسیون کتونی روزمره", href: "/shop?category=کتونی" },
  { label: "سیستم طراحی (Styleguide)", href: "/styleguide" },
] as const;

export function Footer() {
  const todayHours = getTodayHours();
  const openNow = isStoreOpen();
  const mapLinks = getMapLinks();

  return (
    <footer className="border-t border-sage-100 bg-canvas">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-x-reverse md:divide-sage-100">
          {/* Column 1: Shop Categories */}
          <div className="md:pe-8">
            <p className="text-lg font-extrabold text-ink">{storeConfig.name}</p>
            <p className="mt-2 max-w-xs text-sm leading-6 text-ink-muted">
              منتخب کیف و کفش‌های چرم طبیعی تبریز و مدل‌های روزمره با عرضه حضوری در اصفهان و
              ارسال سراسری.
            </p>
            <ul className="mt-6 grid grid-cols-2 gap-y-2.5 text-sm">
              {CATEGORY_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-ink-muted transition-colors hover:text-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Isfahan Physical Store */}
          <div className="border-t border-sage-100 pt-8 md:border-t-0 md:px-8 md:pt-0">
            <h2 className="text-sm font-semibold text-ink">فروشگاه حضوری اصفهان</h2>
            <dl className="mt-4 divide-y divide-sage-100 text-sm">
              <div className="flex items-start justify-between gap-4 py-2.5">
                <dt className="shrink-0 text-ink-muted">نشانی</dt>
                <dd className="text-end leading-6 text-ink">{storeConfig.address.line}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-ink-muted">ساعت کاری ({todayHours.day})</dt>
                <dd className="tabular-nums text-ink">{formatWorkingHours(todayHours)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-ink-muted">وضعیت اکنون</dt>
                <dd className="font-medium text-sage-700">
                  {openNow ? "باز برای مراجعه حضوری" : "بسته است"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-ink-muted">تلفن ثابت</dt>
                <dd className="tabular-nums text-ink">
                  <a href={`tel:${storeConfig.phone}`} className="hover:text-sage-700">
                    {storeConfig.phoneDisplay}
                  </a>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-ink-muted">موبایل / واتساپ</dt>
                <dd className="tabular-nums text-ink">
                  <a
                    href={storeConfig.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-sage-700"
                  >
                    {storeConfig.mobileDisplay}
                  </a>
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
              <Link
                href="/stores"
                className="inline-flex items-center gap-1 font-semibold text-sage-700 hover:text-[#5E6E46]"
              >
                اطلاعات و نقشه شعبه
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
              </Link>
              {mapLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-ink-muted underline-offset-4 hover:text-ink hover:underline"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>

          {/* Column 3: Customer Care & Social */}
          <div className="border-t border-sage-100 pt-8 md:border-t-0 md:ps-8 md:pt-0">
            <h2 className="text-sm font-semibold text-ink">راهنما و خدمات مشتریان</h2>
            <ul className="mt-4 divide-y divide-sage-100 text-sm">
              {CARE_LINKS.map((item) => (
                <li key={item.href} className="py-2.5 first:pt-0">
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1.5 text-ink-muted transition-colors hover:text-ink"
                  >
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-6 border-t border-sage-100 pt-4">
              <p className="text-xs text-ink-muted">ارتباط و شبکه‌های اجتماعی</p>
              <div className="mt-3 grid gap-2">
                <a
                  href={storeConfig.telegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-3 rounded-tile border border-sage-100 bg-canvas px-3 py-2.5 transition-colors hover:border-sage-400 hover:bg-sage-50/50"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-tile bg-sage-50 text-sage-700 transition-colors group-hover:bg-sage-100">
                    <TelegramIcon className="h-4 w-4" />
                  </span>
                  <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-ink">تلگرام</span>
                    <span
                      dir="ltr"
                      className="truncate text-xs font-medium text-sage-700"
                    >
                      {storeConfig.telegramHandle}
                    </span>
                  </span>
                </a>
                <a
                  href={storeConfig.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-3 rounded-tile border border-sage-100 bg-canvas px-3 py-2.5 transition-colors hover:border-sage-400 hover:bg-sage-50/50"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-tile bg-sage-50 text-sage-700 transition-colors group-hover:bg-sage-100">
                    <WhatsAppIcon className="h-4 w-4" />
                  </span>
                  <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
                    <span className="text-xs font-medium text-ink">واتساپ</span>
                    <span className="truncate text-xs tabular-nums text-ink-muted transition-colors group-hover:text-sage-700">
                      {storeConfig.mobileDisplay}
                    </span>
                  </span>
                </a>
                <a
                  href={storeConfig.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-3 rounded-tile border border-sage-100 bg-canvas px-3 py-2.5 transition-colors hover:border-sage-400 hover:bg-sage-50/50"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-tile bg-sage-50 text-sage-700 transition-colors group-hover:bg-sage-100">
                    <InstagramIcon className="h-4 w-4" />
                  </span>
                  <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
                    <span className="text-xs font-medium text-ink">اینستاگرام</span>
                    <span
                      dir="ltr"
                      className="truncate text-xs text-ink-muted transition-colors group-hover:text-sage-700"
                    >
                      {storeConfig.instagramHandle}
                    </span>
                  </span>
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-sage-100 pt-6 text-xs text-ink-muted">
          <p>{storeConfig.name} — کیف و کفش چرم در اصفهان</p>
          <p>ارسال سراسری · امکان تست سایز حضوری در شعبه اصفهان</p>
        </div>
      </div>
    </footer>
  );
}
