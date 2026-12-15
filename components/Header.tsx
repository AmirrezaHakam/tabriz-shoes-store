"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Menu, Search, ShoppingBag, X } from "lucide-react";
import { SearchModal } from "@/components/SearchModal";
import { useCartHydration, useCartStore } from "@/lib/cart-store";
import { toPersianDigits } from "@/lib/format";
import { formatWorkingHours, getTodayHours, isStoreOpen, storeConfig } from "@/lib/store-config";

type NavItem = {
  id: string;
  label: string;
  href: string;
};

const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { id: "men", label: "مردانه", href: "/shop?audience=مردانه" },
  { id: "women", label: "زنانه", href: "/shop?audience=زنانه" },
  { id: "kids", label: "بچگانه", href: "/shop?audience=بچگانه" },
  { id: "leather", label: "چرم طبیعی", href: "/shop?material=چرم طبیعی" },
  { id: "all", label: "همه محصولات", href: "/shop" },
  { id: "stores", label: "فروشگاه اصفهان", href: "/stores" },
];

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 380,
  damping: 32,
};

function getActiveNavId(
  pathname: string,
  audience: string | null,
  material: string | null,
): string | null {
  if (pathname === "/stores") {
    return "stores";
  }
  if (pathname === "/shop") {
    if (audience === "مردانه") return "men";
    if (audience === "زنانه") return "women";
    if (audience === "بچگانه") return "kids";
    if (material === "چرم طبیعی") return "leather";
    return "all";
  }
  return null;
}

function DesktopNavLinks() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const activeId = getActiveNavId(
    pathname,
    searchParams.get("audience"),
    searchParams.get("material"),
  );

  return (
    <nav aria-label="منوی اصلی" className="hidden items-center gap-6 lg:flex">
      {NAV_ITEMS.map((item) => {
        const isActive = item.id === activeId;
        return (
          <Link
            key={item.id}
            href={item.href}
            className={`relative py-2 text-sm transition-colors ${
              isActive ? "font-semibold text-ink" : "text-ink-muted hover:text-ink"
            }`}
          >
            {item.label}
            {isActive ? (
              <motion.span
                layoutId="header-active-underline"
                transition={prefersReducedMotion ? { duration: 0 } : SPRING_TRANSITION}
                className="absolute inset-x-0 bottom-0 h-[2px] bg-sage-700"
              />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

function DesktopNavFallback() {
  return (
    <nav aria-label="منوی اصلی" className="hidden items-center gap-6 lg:flex">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          className="py-2 text-sm text-ink-muted transition-colors hover:text-ink"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}



export function Header() {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const hydrated = useCartHydration();
  const items = useCartStore((state) => state.items);
  const openDrawer = useCartStore((state) => state.openDrawer);

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);

  const mobileMenuOpen = mobileMenuPath === pathname;
  const cartCount = hydrated ? items.reduce((sum, item) => sum + item.quantity, 0) : 0;

  useEffect(() => {
    function handleGlobalKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && (event.key.toLowerCase() === "k" || event.code === "KeyK")) {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }

    window.addEventListener("keydown", handleGlobalKey);
    return () => window.removeEventListener("keydown", handleGlobalKey);
  }, []);

  const todayHours = getTodayHours();
  const storeOpen = isStoreOpen();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-sage-100 bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* RTL Start: Brand wordmark */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuPath(pathname)}
              aria-label="باز کردن منو"
              className="grid h-10 w-10 place-items-center rounded-tile border border-sage-100 text-ink transition-colors hover:border-sage-400 lg:hidden"
            >
              <Menu className="h-4.5 w-4.5" strokeWidth={1.8} />
            </button>

            <Link href="/" className="flex items-baseline gap-2.5">
              <span className="text-lg font-extrabold tracking-tight text-ink sm:text-xl">
                کیف و کفش تبریز
              </span>
              <span className="hidden text-xs text-ink-muted sm:inline">اصفهان</span>
            </Link>
          </div>

          {/* Center: Editorial navigation */}
          <Suspense fallback={<DesktopNavFallback />}>
            <DesktopNavLinks />
          </Suspense>

          {/* RTL End: Search & Cart */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-tile border border-sage-100 bg-canvas px-2.5 text-sm text-ink-muted transition-colors hover:border-sage-400 hover:text-ink sm:px-3"
            >
              <Search className="h-4 w-4 text-ink" strokeWidth={1.8} />
              <span className="sr-only sm:not-sr-only sm:text-xs">جستجو</span>
              <kbd
                dir="ltr"
                aria-hidden="true"
                className="hidden border-s border-sage-100 ps-2 font-mono text-[10px] text-ink-muted md:inline"
              >
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={openDrawer}
              aria-label="سبد خرید"
              className="relative grid h-10 w-10 place-items-center rounded-tile border border-sage-100 bg-canvas text-ink transition-colors hover:border-sage-400"
            >
              <ShoppingBag className="h-4.5 w-4.5" strokeWidth={1.8} />
              {cartCount > 0 ? (
                <span className="absolute -top-1.5 -start-1.5 grid min-w-5 h-5 place-items-center rounded-full bg-sage-700 px-1 text-[10px] font-semibold tabular-nums text-canvas">
                  {toPersianDigits(cartCount)}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Mobile RTL Slide-over Drawer */}
      <AnimatePresence>
        {mobileMenuOpen ? (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="منوی موبایل"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
              onClick={() => setMobileMenuPath(null)}
              className="fixed inset-0 bg-ink/25 backdrop-blur-xs"
            />

            <motion.aside
              initial={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
              transition={prefersReducedMotion ? { duration: 0 } : SPRING_TRANSITION}
              className="fixed inset-y-0 start-0 z-10 flex w-[82vw] max-w-xs flex-col border-e border-sage-100 bg-canvas"
            >
              <div className="flex h-16 items-center justify-between border-b border-sage-100 px-4">
                <Link
                  href="/"
                  onClick={() => setMobileMenuPath(null)}
                  className="text-base font-extrabold text-ink"
                >
                  کیف و کفش تبریز
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuPath(null)}
                  aria-label="بستن منو"
                  className="grid h-9 w-9 place-items-center rounded-tile text-ink-muted hover:bg-sage-50 hover:text-ink"
                >
                  <X className="h-4.5 w-4.5" strokeWidth={1.8} />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto px-4 py-4">
                <ul className="divide-y divide-sage-100">
                  {NAV_ITEMS.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileMenuPath(null)}
                        className="flex items-center justify-between py-3.5 text-[15px] font-medium text-ink transition-colors hover:text-sage-700"
                      >
                        <span>{item.label}</span>
                        <ArrowLeft className="h-4 w-4 text-sage-400" strokeWidth={1.7} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="border-t border-sage-100 bg-sage-50/60 p-4 text-xs">
                <div className="flex items-center justify-between border-b border-sage-100 pb-2">
                  <span className="text-ink-muted">شعبه {storeConfig.city}</span>
                  <span className="font-medium text-ink">
                    {storeOpen ? "اکنون باز است" : "اکنون بسته است"}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-ink-muted">
                  <span>{todayHours.day}</span>
                  <span className="tabular-nums">{formatWorkingHours(todayHours)}</span>
                </div>
                <p className="mt-2 leading-5 text-ink-muted">{storeConfig.address.line}</p>
                <a
                  href={storeConfig.telegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex font-semibold text-sage-700 hover:text-[#5E6E46]"
                >
                  پشتیبانی و سفارش در تلگرام {storeConfig.telegramHandle}
                </a>
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
