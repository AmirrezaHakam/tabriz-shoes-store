"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  CheckCircle2,
  ClipboardList,
  LogOut,
  PackageSearch,
  RefreshCw,
  Search,
  ShoppingBag,
} from "lucide-react";
import { GrainOverlay } from "@/components/GrainOverlay";
import {
  ADMIN_RESERVATION_STATUSES,
  type AdminOverviewResponse,
  type AdminReservationStatus,
} from "@/lib/admin-types";
import { formatIrt, formatNumber, toPersianDigits } from "@/lib/format";

type Tab = "reservations" | "orders" | "inventory";
type StockFilter = "all" | "low" | "out";
type StockDrafts = Record<string, { stockQty: string; storeStockQty: string }>;

const TABS: ReadonlyArray<{ id: Tab; label: string; icon: typeof ClipboardList }> = [
  { id: "reservations", label: "رزروهای پرو حضوری", icon: ClipboardList },
  { id: "orders", label: "سفارش‌ها", icon: ShoppingBag },
  { id: "inventory", label: "موجودی انبار و فروشگاه", icon: PackageSearch },
];

const STATUS_LABELS: Record<string, string> = {
  PENDING: "در انتظار تأیید",
  CONFIRMED: "تأییدشده",
  COMPLETED: "تکمیل‌شده",
  CANCELLED: "لغوشده",
};

const DELIVERY_LABELS: Record<string, string> = {
  SHIPPING: "ارسال پستی / پیک",
  STORE_PICKUP: "تحویل حضوری در اصفهان",
};

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 380,
  damping: 32,
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function parseStockValue(value: string): number | null {
  const normalized = value.replace(/[۰-۹]/g, (digit) =>
    String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)),
  );
  if (!/^\d+$/.test(normalized)) return null;
  const parsed = Number(normalized);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}

function StatusIndicator({ status }: { status: string }) {
  const isPositive = status === "CONFIRMED" || status === "COMPLETED";
  const isPending = status === "PENDING";

  return (
    <span
      className={`inline-flex items-center gap-2 text-xs font-medium ${
        isPositive ? "text-sage-700" : isPending ? "text-ink" : "text-ink-muted"
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${
          isPositive
            ? "bg-sage-700"
            : isPending
              ? "bg-sage-400"
              : "bg-ink-muted/40"
        }`}
      />
      <span>{STATUS_LABELS[status] ?? status}</span>
    </span>
  );
}

export function AdminDashboardClient({
  initialAuthenticated,
}: {
  initialAuthenticated: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();

  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(initialAuthenticated);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("reservations");
  const [inventoryQuery, setInventoryQuery] = useState("");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [inventoryPage, setInventoryPage] = useState(1);
  const [stockDrafts, setStockDrafts] = useState<StockDrafts>({});
  const [reservationDrafts, setReservationDrafts] = useState<Record<string, string>>({});
  const [busyRows, setBusyRows] = useState<Record<string, boolean>>({});
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [savedRows, setSavedRows] = useState<Record<string, boolean>>({});

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch("/api/admin/overview", { cache: "no-store" });
      if (response.status === 401) {
        setAuthenticated(false);
        setOverview(null);
        return;
      }
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || "دریافت اطلاعات ناموفق بود.");
      }
      setOverview((await response.json()) as AdminOverviewResponse);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "خطا در ارتباط با سرور.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) void loadOverview();
  }, [authenticated, loadOverview]);

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    if (loggingIn || !password) return;
    setLoggingIn(true);
    setLoginError(null);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setLoginError(body?.error || "ورود ناموفق بود.");
        return;
      }
      setPassword("");
      setAuthenticated(true);
    } catch {
      setLoginError("خطا در ارتباط با سرور.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      setAuthenticated(false);
      setOverview(null);
      setPassword("");
      setLoginError(null);
      setLoadError(null);
      setStockDrafts({});
      setReservationDrafts({});
      setRowErrors({});
      setSavedRows({});
    }
  }

  async function updateReservation(id: string) {
    const status = reservationDrafts[id];
    if (!status || busyRows[id]) return;
    setBusyRows((prev) => ({ ...prev, [id]: true }));
    setRowErrors((prev) => ({ ...prev, [id]: "" }));
    setSavedRows((prev) => ({ ...prev, [id]: false }));
    try {
      const response = await fetch(`/api/admin/reservations/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || "به‌روزرسانی رزرو ناموفق بود.");
      }
      setSavedRows((prev) => ({ ...prev, [id]: true }));
      await loadOverview();
    } catch (error) {
      setRowErrors((prev) => ({
        ...prev,
        [id]: error instanceof Error ? error.message : "خطا در ارتباط با سرور.",
      }));
    } finally {
      setBusyRows((prev) => ({ ...prev, [id]: false }));
    }
  }

  async function updateVariant(id: string) {
    const draft = stockDrafts[id];
    if (!draft || busyRows[id]) return;

    const stockQty = parseStockValue(draft.stockQty);
    const storeStockQty = parseStockValue(draft.storeStockQty);
    if (stockQty === null || storeStockQty === null) {
      setRowErrors((prev) => ({ ...prev, [id]: "موجودی باید عدد صحیح و غیرمنفی باشد." }));
      return;
    }

    setBusyRows((prev) => ({ ...prev, [id]: true }));
    setRowErrors((prev) => ({ ...prev, [id]: "" }));
    setSavedRows((prev) => ({ ...prev, [id]: false }));
    try {
      const response = await fetch(`/api/admin/variants/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stockQty, storeStockQty }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || "به‌روزرسانی موجودی ناموفق بود.");
      }
      setSavedRows((prev) => ({ ...prev, [id]: true }));
      setStockDrafts((prev) => ({
        ...prev,
        [id]: {
          stockQty: String(stockQty),
          storeStockQty: String(storeStockQty),
        },
      }));
      await loadOverview();
    } catch (error) {
      setRowErrors((prev) => ({
        ...prev,
        [id]: error instanceof Error ? error.message : "خطا در ارتباط با سرور.",
      }));
    } finally {
      setBusyRows((prev) => ({ ...prev, [id]: false }));
    }
  }

  const filteredVariants = useMemo(() => {
    const query = inventoryQuery.trim().toLocaleLowerCase("fa-IR");
    return (overview?.variants ?? []).filter((variant) => {
      const haystack = [
        variant.product.title,
        variant.product.skuCode,
        variant.sku,
        variant.colorway.name,
        String(variant.size),
      ]
        .join(" ")
        .toLocaleLowerCase("fa-IR");
      if (query && !haystack.includes(query)) return false;
      if (stockFilter === "low") {
        return variant.stockQty <= 2 || variant.storeStockQty <= 1;
      }
      if (stockFilter === "out") {
        return variant.stockQty === 0 && variant.storeStockQty === 0;
      }
      return true;
    });
  }, [inventoryQuery, overview?.variants, stockFilter]);

  const INVENTORY_PAGE_SIZE = 40;
  const inventoryTotalPages = Math.max(1, Math.ceil(filteredVariants.length / INVENTORY_PAGE_SIZE));
  const safeInventoryPage = Math.min(inventoryPage, inventoryTotalPages);
  const pagedVariants = useMemo(() => {
    const start = (safeInventoryPage - 1) * INVENTORY_PAGE_SIZE;
    return filteredVariants.slice(start, start + INVENTORY_PAGE_SIZE);
  }, [filteredVariants, safeInventoryPage]);

  if (!authenticated) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col px-4 py-16 sm:py-24">
        <div className="relative overflow-hidden rounded-[10px] border border-sage-100 bg-sage-50/50 p-7 sm:p-8">
          <GrainOverlay />
          <div className="relative z-10">
            <p className="text-xs font-medium text-sage-700">مدیریت فروشگاه</p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink">
              ورود به پنل کیف و کفش تبریز
            </h1>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              برای مشاهده رزروهای پرو حضوری، سفارش‌ها و کنترل موجودی، رمز عبور مدیریت را وارد
              کنید.
            </p>

            <form onSubmit={handleLogin} className="mt-7 space-y-4">
              <div>
                <label htmlFor="admin-password" className="mb-1.5 block text-xs font-medium text-ink">
                  رمز عبور مدیریت
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  dir="ltr"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setLoginError(null);
                  }}
                  className="h-11 w-full rounded-[8px] border border-sage-100 bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-sage-700 focus:outline-none"
                  placeholder="••••••••"
                />
              </div>

              {loginError ? (
                <p className="text-xs font-medium text-[#9B2C2C]">{loginError}</p>
              ) : null}

              <button
                type="submit"
                disabled={loggingIn || !password}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-[22px] bg-sage-700 px-6 text-[15px] font-semibold text-canvas transition-colors hover:bg-[#4C5A38] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {loggingIn ? "در حال ورود..." : "ورود به پنل"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const metrics = [
    {
      label: "کل سفارش‌ها",
      value: formatNumber(overview?.stats.totalOrders ?? 0),
      hint: "سفارش‌های ثبت‌شده",
    },
    {
      label: "رزروهای در انتظار",
      value: formatNumber(overview?.stats.pendingReservations ?? 0),
      hint: "نیاز به بررسی شعبه",
    },
    {
      label: "واریانت‌های کم‌موجودی",
      value: formatNumber(overview?.stats.lowStockVariants ?? 0),
      hint: "انبار یا فروشگاه اصفهان",
    },
    {
      label: "درآمد کل",
      value: formatIrt(overview?.stats.totalRevenueIrt ?? 0),
      hint: "مجموع سفارش‌های ثبت‌شده",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Top Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-sage-100 pb-6">
        <div>
          <p className="text-xs font-medium text-sage-700">پنل مدیریت · اصفهان</p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            نمای کلی فروشگاه
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadOverview()}
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-sage-100 bg-canvas px-3.5 text-xs font-medium text-ink transition-colors hover:border-sage-400 hover:bg-sage-50/40 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-sage-700 ${loading ? "animate-spin" : ""}`} strokeWidth={1.8} />
            <span>به‌روزرسانی</span>
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-sage-100 bg-canvas px-3.5 text-xs font-medium text-ink transition-colors hover:border-sage-400 hover:bg-sage-50/40"
          >
            <LogOut className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.8} />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {loadError ? (
        <p className="mt-6 border-y border-sage-100 py-3 text-xs font-medium text-[#9B2C2C]">
          {loadError}
        </p>
      ) : null}

      {/* Hairline-Separated 4-Metric Summary Strip */}
      <section aria-label="آمار کلیدی" className="mt-7 grid grid-cols-2 gap-px border-y border-sage-100 bg-sage-100 lg:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className="bg-canvas px-4 py-5 sm:px-6">
            <p className="text-xs text-ink-muted">{metric.label}</p>
            <p className="mt-2 text-xl font-extrabold tabular-nums text-ink sm:text-2xl">
              {metric.value}
            </p>
            <p className="mt-1 text-[11px] text-ink-muted">{metric.hint}</p>
          </div>
        ))}
      </section>

      {/* Tab Bar with motion layoutId underline */}
      <div
        role="tablist"
        aria-label="بخش‌های مدیریت"
        className="mt-8 flex items-center gap-6 overflow-x-auto border-b border-sage-100"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`relative inline-flex shrink-0 items-center gap-2 py-3 text-sm transition-colors ${
                active ? "font-semibold text-ink" : "text-ink-muted hover:text-ink"
              }`}
            >
              <Icon
                className={`h-4 w-4 ${active ? "text-sage-700" : "text-ink-muted"}`}
                strokeWidth={1.8}
              />
              <span>{tab.label}</span>
              {active ? (
                <motion.span
                  layoutId="admin-active-tab"
                  transition={prefersReducedMotion ? { duration: 0 } : SPRING_TRANSITION}
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-sage-700"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {loading && !overview ? (
        <div className="mt-8 space-y-3">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="h-14 animate-pulse rounded-[8px] bg-sage-50/60" />
          ))}
        </div>
      ) : null}

      <AnimatePresence mode="wait" initial={false}>
        {/* Tab 1: Reservations */}
        {activeTab === "reservations" ? (
          <motion.section
            key="reservations"
            role="tabpanel"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.16 }}
            className="mt-6"
          >
            {(overview?.reservations.length ?? 0) === 0 ? (
              <p className="border-y border-sage-100 py-10 text-center text-sm text-ink-muted">
                رزروی ثبت نشده است.
              </p>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block">
                  <table className="w-full border-y border-sage-100 text-start text-xs">
                    <thead>
                      <tr className="border-b border-sage-100 text-ink-muted">
                        <th className="py-3 pe-4 text-start font-medium">مشتری</th>
                        <th className="px-4 py-3 text-start font-medium">مدل و سایز</th>
                        <th className="px-4 py-3 text-start font-medium">تاریخ مراجعه</th>
                        <th className="px-4 py-3 text-start font-medium">وضعیت</th>
                        <th className="py-3 ps-4 text-start font-medium">تغییر وضعیت</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sage-100">
                      {overview?.reservations.map((reservation) => {
                        const status = reservationDrafts[reservation.id] ?? reservation.status;
                        const busy = Boolean(busyRows[reservation.id]);
                        return (
                          <tr key={reservation.id} className="align-top">
                            <td className="py-4 pe-4">
                              <p className="font-semibold text-ink">{reservation.customerName}</p>
                              <p className="mt-1 tabular-nums text-ink-muted" dir="ltr">
                                {toPersianDigits(reservation.customerPhone)}
                              </p>
                            </td>
                            <td className="px-4 py-4">
                              <p className="font-medium text-ink">{reservation.variant.product.title}</p>
                              <p className="mt-1 text-ink-muted">
                                {reservation.variant.colorway.name} · سایز{" "}
                                <span className="tabular-nums">
                                  {toPersianDigits(reservation.variant.size)}
                                </span>
                                <span className="ms-2 font-mono text-[11px]" dir="ltr">
                                  {reservation.variant.sku}
                                </span>
                              </p>
                            </td>
                            <td className="px-4 py-4">
                              <p className="tabular-nums text-ink">
                                {formatDate(reservation.preferredDate)}
                              </p>
                              <p className="mt-1 tabular-nums text-[11px] text-ink-muted">
                                موجودی شعبه: {toPersianDigits(reservation.variant.storeStockQty)} جفت
                              </p>
                            </td>
                            <td className="px-4 py-4">
                              <StatusIndicator status={reservation.status} />
                            </td>
                            <td className="py-4 ps-4">
                              <div className="flex flex-wrap items-center gap-2">
                                <select
                                  id={`reservation-status-desktop-${reservation.id}`}
                                  aria-label={`وضعیت رزرو ${reservation.customerName}`}
                                  value={status}
                                  onChange={(event) =>
                                    setReservationDrafts((prev) => ({
                                      ...prev,
                                      [reservation.id]: event.target.value,
                                    }))
                                  }
                                  className="h-9 min-w-36 rounded-[8px] border border-sage-100 bg-canvas px-2.5 text-xs text-ink focus:border-sage-700 focus:outline-none"
                                >
                                  {ADMIN_RESERVATION_STATUSES.map((value: AdminReservationStatus) => (
                                    <option key={value} value={value}>
                                      {STATUS_LABELS[value]}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => void updateReservation(reservation.id)}
                                  disabled={busy || status === reservation.status}
                                  className="h-9 rounded-[8px] bg-sage-700 px-3.5 text-xs font-semibold text-canvas transition-colors hover:bg-[#4C5A38] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  {busy ? "..." : "ذخیره"}
                                </button>
                                {savedRows[reservation.id] ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sage-700">
                                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.9} />
                                    ذخیره شد
                                  </span>
                                ) : null}
                                {rowErrors[reservation.id] ? (
                                  <span className="text-[11px] text-[#9B2C2C]">
                                    {rowErrors[reservation.id]}
                                  </span>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Stacked Hairline Rows */}
                <div className="divide-y divide-sage-100 border-y border-sage-100 md:hidden">
                  {overview?.reservations.map((reservation) => {
                    const status = reservationDrafts[reservation.id] ?? reservation.status;
                    const busy = Boolean(busyRows[reservation.id]);
                    return (
                      <div key={reservation.id} className="space-y-3 py-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink">
                              {reservation.customerName}
                            </p>
                            <p className="mt-0.5 text-xs tabular-nums text-ink-muted" dir="ltr">
                              {toPersianDigits(reservation.customerPhone)}
                            </p>
                          </div>
                          <StatusIndicator status={reservation.status} />
                        </div>

                        <div className="space-y-1 text-xs text-ink-muted">
                          <p className="font-medium text-ink">{reservation.variant.product.title}</p>
                          <p>
                            {reservation.variant.colorway.name} · سایز{" "}
                            <span className="tabular-nums">
                              {toPersianDigits(reservation.variant.size)}
                            </span>
                          </p>
                          <p className="tabular-nums">
                            {formatDate(reservation.preferredDate)} · موجودی شعبه:{" "}
                            {toPersianDigits(reservation.variant.storeStockQty)} جفت
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <select
                            id={`reservation-status-mobile-${reservation.id}`}
                            aria-label={`وضعیت رزرو ${reservation.customerName}`}
                            value={status}
                            onChange={(event) =>
                              setReservationDrafts((prev) => ({
                                ...prev,
                                [reservation.id]: event.target.value,
                              }))
                            }
                            className="h-9 min-w-36 flex-1 rounded-[8px] border border-sage-100 bg-canvas px-2.5 text-xs text-ink focus:border-sage-700 focus:outline-none"
                          >
                            {ADMIN_RESERVATION_STATUSES.map((value: AdminReservationStatus) => (
                              <option key={value} value={value}>
                                {STATUS_LABELS[value]}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => void updateReservation(reservation.id)}
                            disabled={busy || status === reservation.status}
                            className="h-9 rounded-[8px] bg-sage-700 px-4 text-xs font-semibold text-canvas transition-colors hover:bg-[#4C5A38] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {busy ? "..." : "ذخیره"}
                          </button>
                        </div>

                        {savedRows[reservation.id] ? (
                          <p className="inline-flex items-center gap-1 text-[11px] font-medium text-sage-700">
                            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.9} />
                            ذخیره شد
                          </p>
                        ) : null}
                        {rowErrors[reservation.id] ? (
                          <p className="text-[11px] text-[#9B2C2C]">{rowErrors[reservation.id]}</p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </motion.section>
        ) : null}

        {/* Tab 2: Orders */}
        {activeTab === "orders" ? (
          <motion.section
            key="orders"
            role="tabpanel"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.16 }}
            className="mt-6"
          >
            {(overview?.orders.length ?? 0) === 0 ? (
              <p className="border-y border-sage-100 py-10 text-center text-sm text-ink-muted">
                سفارشی ثبت نشده است.
              </p>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block">
                  <table className="w-full border-y border-sage-100 text-start text-xs">
                    <thead>
                      <tr className="border-b border-sage-100 text-ink-muted">
                        <th className="py-3 pe-4 text-start font-medium">کد پیگیری</th>
                        <th className="px-4 py-3 text-start font-medium">مشتری</th>
                        <th className="px-4 py-3 text-start font-medium">روش تحویل</th>
                        <th className="px-4 py-3 text-start font-medium">تعداد اقلام</th>
                        <th className="px-4 py-3 text-start font-medium">مبلغ کل</th>
                        <th className="py-3 ps-4 text-end font-medium">تاریخ ثبت</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sage-100">
                      {overview?.orders.map((order) => (
                        <tr key={order.id}>
                          <td className="py-3.5 pe-4 font-mono font-semibold tabular-nums text-ink" dir="ltr">
                            {order.trackingCode}
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-medium text-ink">{order.customerName}</p>
                            <p className="mt-0.5 text-[11px] tabular-nums text-ink-muted" dir="ltr">
                              {toPersianDigits(order.customerPhone)}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-ink">
                            {DELIVERY_LABELS[order.deliveryMethod] ?? order.deliveryMethod}
                          </td>
                          <td className="px-4 py-3.5 tabular-nums text-ink">
                            {toPersianDigits(order.itemsCount)} جفت
                          </td>
                          <td className="px-4 py-3.5 font-semibold tabular-nums text-ink">
                            {formatIrt(order.totalIrt)}
                          </td>
                          <td className="py-3.5 ps-4 text-end tabular-nums text-[11px] text-ink-muted">
                            {formatDate(order.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Stacked Hairline Rows */}
                <div className="divide-y divide-sage-100 border-y border-sage-100 md:hidden">
                  {overview?.orders.map((order) => (
                    <div key={order.id} className="space-y-2 py-4 text-xs">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono font-semibold tabular-nums text-ink" dir="ltr">
                          {order.trackingCode}
                        </span>
                        <span className="font-semibold tabular-nums text-ink">
                          {formatIrt(order.totalIrt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 text-ink-muted">
                        <span className="font-medium text-ink">{order.customerName}</span>
                        <span className="tabular-nums" dir="ltr">
                          {toPersianDigits(order.customerPhone)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 text-[11px] text-ink-muted">
                        <span>
                          {DELIVERY_LABELS[order.deliveryMethod] ?? order.deliveryMethod} ·{" "}
                          <span className="tabular-nums">{toPersianDigits(order.itemsCount)}</span>{" "}
                          جفت
                        </span>
                        <span className="tabular-nums">{formatDate(order.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </motion.section>
        ) : null}

        {/* Tab 3: Inventory */}
        {activeTab === "inventory" ? (
          <motion.section
            key="inventory"
            role="tabpanel"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.16 }}
            className="mt-6"
          >
            <div className="mb-5 flex flex-wrap items-center gap-3">
              <div className="relative min-w-52 flex-1">
                <Search
                  className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  strokeWidth={1.8}
                />
                <input
                  id="admin-inventory-search"
                  name="inventoryQuery"
                  type="search"
                  value={inventoryQuery}
                  onChange={(event) => {
                    setInventoryQuery(event.target.value);
                    setInventoryPage(1);
                  }}
                  placeholder="جستجو بر اساس نام مدل، کد SKU یا رنگ..."
                  className="h-10 w-full rounded-[8px] border border-sage-100 bg-canvas ps-10 pe-3 text-xs text-ink placeholder:text-ink-muted/60 focus:border-sage-700 focus:outline-none"
                />
              </div>
              <select
                id="admin-inventory-filter"
                name="stockFilter"
                value={stockFilter}
                onChange={(event) => {
                  setStockFilter(event.target.value as StockFilter);
                  setInventoryPage(1);
                }}
                aria-label="فیلتر موجودی"
                className="h-10 rounded-[8px] border border-sage-100 bg-canvas px-3 text-xs text-ink focus:border-sage-700 focus:outline-none"
              >
                <option value="all">همه واریانت‌ها</option>
                <option value="low">کم‌موجودی</option>
                <option value="out">ناموجود</option>
              </select>
              <span className="text-xs tabular-nums text-ink-muted">
                {toPersianDigits(filteredVariants.length)} واریانت
              </span>
            </div>

            {filteredVariants.length === 0 ? (
              <p className="border-y border-sage-100 py-10 text-center text-sm text-ink-muted">
                واریانتی مطابق فیلتر یافت نشد.
              </p>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block">
                  <table className="w-full border-y border-sage-100 text-start text-xs">
                    <thead>
                      <tr className="border-b border-sage-100 text-ink-muted">
                        <th className="py-3 pe-4 text-start font-medium">محصول</th>
                        <th className="px-4 py-3 text-start font-medium">رنگ و سایز</th>
                        <th className="px-4 py-3 text-start font-medium">موجودی انبار</th>
                        <th className="px-4 py-3 text-start font-medium">موجودی فروشگاه</th>
                        <th className="py-3 ps-4 text-start font-medium">ذخیره و وضعیت</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sage-100">
                      {pagedVariants.map((variant) => {
                        const draft = stockDrafts[variant.id] ?? {
                          stockQty: String(variant.stockQty),
                          storeStockQty: String(variant.storeStockQty),
                        };
                        const busy = Boolean(busyRows[variant.id]);
                        const dirty =
                          draft.stockQty !== String(variant.stockQty) ||
                          draft.storeStockQty !== String(variant.storeStockQty);

                        return (
                          <tr key={variant.id} className="align-middle">
                            <td className="py-3.5 pe-4">
                              <p className="font-medium text-ink">{variant.product.title}</p>
                              <p className="mt-0.5 font-mono text-[11px] text-ink-muted" dir="ltr">
                                {variant.product.skuCode}
                              </p>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2 text-ink">
                                <span
                                  aria-hidden="true"
                                  className="h-3 w-3 shrink-0 rounded-full border border-sage-200"
                                  style={{ backgroundColor: variant.colorway.hexCode }}
                                />
                                <span>
                                  {variant.colorway.name} · سایز{" "}
                                  <span className="tabular-nums">
                                    {toPersianDigits(variant.size)}
                                  </span>
                                </span>
                              </div>
                              <p className="mt-0.5 font-mono text-[11px] text-ink-muted" dir="ltr">
                                {variant.sku}
                              </p>
                            </td>
                            <td className="px-4 py-3.5">
                              <input
                                id={`desktop-stock-${variant.id}`}
                                name={`desktop-stock-${variant.id}`}
                                type="text"
                                inputMode="numeric"
                                dir="ltr"
                                aria-label={`موجودی انبار ${variant.sku}`}
                                value={draft.stockQty}
                                onChange={(event) => {
                                  setSavedRows((prev) => ({ ...prev, [variant.id]: false }));
                                  setStockDrafts((prev) => ({
                                    ...prev,
                                    [variant.id]: {
                                      ...draft,
                                      stockQty: event.target.value,
                                    },
                                  }));
                                }}
                                className="h-9 w-24 rounded-[8px] border border-sage-100 bg-canvas px-2.5 text-center tabular-nums text-ink focus:border-sage-700 focus:outline-none"
                              />
                            </td>
                            <td className="px-4 py-3.5">
                              <input
                                id={`desktop-store-stock-${variant.id}`}
                                name={`desktop-store-stock-${variant.id}`}
                                type="text"
                                inputMode="numeric"
                                dir="ltr"
                                aria-label={`موجودی فروشگاه ${variant.sku}`}
                                value={draft.storeStockQty}
                                onChange={(event) => {
                                  setSavedRows((prev) => ({ ...prev, [variant.id]: false }));
                                  setStockDrafts((prev) => ({
                                    ...prev,
                                    [variant.id]: {
                                      ...draft,
                                      storeStockQty: event.target.value,
                                    },
                                  }));
                                }}
                                className="h-9 w-24 rounded-[8px] border border-sage-100 bg-canvas px-2.5 text-center tabular-nums text-ink focus:border-sage-700 focus:outline-none"
                              />
                            </td>
                            <td className="py-3.5 ps-4">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => void updateVariant(variant.id)}
                                  disabled={busy || !dirty}
                                  className="h-9 rounded-[8px] bg-sage-700 px-3.5 text-xs font-semibold text-canvas transition-colors hover:bg-[#4C5A38] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  {busy ? "..." : "ذخیره"}
                                </button>

                                <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
                                  <span
                                    aria-hidden="true"
                                    className={`h-1.5 w-1.5 rounded-full ${
                                      variant.stockQty > 0 ? "bg-sage-700" : "bg-ink-muted/40"
                                    }`}
                                  />
                                  {variant.stockQty > 0 ? "موجود" : "ناموجود"}
                                </span>

                                {savedRows[variant.id] ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sage-700">
                                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.9} />
                                    ذخیره شد
                                  </span>
                                ) : null}

                                {rowErrors[variant.id] ? (
                                  <span className="text-[11px] text-[#9B2C2C]">
                                    {rowErrors[variant.id]}
                                  </span>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Stacked Hairline Rows */}
                <div className="divide-y divide-sage-100 border-y border-sage-100 md:hidden">
                  {pagedVariants.map((variant) => {
                    const draft = stockDrafts[variant.id] ?? {
                      stockQty: String(variant.stockQty),
                      storeStockQty: String(variant.storeStockQty),
                    };
                    const busy = Boolean(busyRows[variant.id]);
                    const dirty =
                      draft.stockQty !== String(variant.stockQty) ||
                      draft.storeStockQty !== String(variant.storeStockQty);

                    return (
                      <div key={variant.id} className="space-y-3 py-4 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-ink">{variant.product.title}</p>
                            <div className="mt-1 flex items-center gap-2 text-ink-muted">
                              <span
                                aria-hidden="true"
                                className="h-3 w-3 shrink-0 rounded-full border border-sage-200"
                                style={{ backgroundColor: variant.colorway.hexCode }}
                              />
                              <span>
                                {variant.colorway.name} · سایز{" "}
                                <span className="tabular-nums">
                                  {toPersianDigits(variant.size)}
                                </span>
                              </span>
                            </div>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] text-ink-muted">
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 rounded-full ${
                                variant.stockQty > 0 ? "bg-sage-700" : "bg-ink-muted/40"
                              }`}
                            />
                            {variant.stockQty > 0 ? "موجود" : "ناموجود"}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label
                              htmlFor={`mobile-stock-${variant.id}`}
                              className="mb-1 block text-[11px] text-ink-muted"
                            >
                              موجودی انبار
                            </label>
                            <input
                              id={`mobile-stock-${variant.id}`}
                              type="text"
                              inputMode="numeric"
                              dir="ltr"
                              value={draft.stockQty}
                              onChange={(event) => {
                                setSavedRows((prev) => ({ ...prev, [variant.id]: false }));
                                setStockDrafts((prev) => ({
                                  ...prev,
                                  [variant.id]: {
                                    ...draft,
                                    stockQty: event.target.value,
                                  },
                                }));
                              }}
                              className="h-9 w-full rounded-[8px] border border-sage-100 bg-canvas px-2.5 text-center tabular-nums text-ink focus:border-sage-700 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`mobile-store-stock-${variant.id}`}
                              className="mb-1 block text-[11px] text-ink-muted"
                            >
                              موجودی فروشگاه
                            </label>
                            <input
                              id={`mobile-store-stock-${variant.id}`}
                              type="text"
                              inputMode="numeric"
                              dir="ltr"
                              value={draft.storeStockQty}
                              onChange={(event) => {
                                setSavedRows((prev) => ({ ...prev, [variant.id]: false }));
                                setStockDrafts((prev) => ({
                                  ...prev,
                                  [variant.id]: {
                                    ...draft,
                                    storeStockQty: event.target.value,
                                  },
                                }));
                              }}
                              className="h-9 w-full rounded-[8px] border border-sage-100 bg-canvas px-2.5 text-center tabular-nums text-ink focus:border-sage-700 focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-ink-muted" dir="ltr">
                            {variant.sku}
                          </span>
                          <div className="flex items-center gap-2">
                            {savedRows[variant.id] ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sage-700">
                                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.9} />
                                ذخیره شد
                              </span>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => void updateVariant(variant.id)}
                              disabled={busy || !dirty}
                              className="h-9 rounded-[8px] bg-sage-700 px-4 text-xs font-semibold text-canvas transition-colors hover:bg-[#4C5A38] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {busy ? "..." : "ذخیره"}
                            </button>
                          </div>
                        </div>

                        {rowErrors[variant.id] ? (
                          <p className="text-[11px] text-[#9B2C2C]">{rowErrors[variant.id]}</p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {inventoryTotalPages > 1 ? (
                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-sage-100 pt-4 text-xs">
                    <span className="tabular-nums text-ink-muted">
                      صفحه {toPersianDigits(safeInventoryPage)} از{" "}
                      {toPersianDigits(inventoryTotalPages)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={safeInventoryPage <= 1}
                        onClick={() => setInventoryPage((prev) => Math.max(1, prev - 1))}
                        className="h-9 rounded-[8px] border border-sage-100 bg-canvas px-3 text-ink transition-colors hover:border-sage-400 disabled:pointer-events-none disabled:opacity-40"
                      >
                        قبلی
                      </button>
                      <button
                        type="button"
                        disabled={safeInventoryPage >= inventoryTotalPages}
                        onClick={() =>
                          setInventoryPage((prev) => Math.min(inventoryTotalPages, prev + 1))
                        }
                        className="h-9 rounded-[8px] border border-sage-100 bg-canvas px-3 text-ink transition-colors hover:border-sage-400 disabled:pointer-events-none disabled:opacity-40"
                      >
                        بعدی
                      </button>
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </motion.section>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
