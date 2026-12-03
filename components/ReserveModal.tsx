"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, CheckCircle2, Clock, MapPin, X } from "lucide-react";
import { GrainOverlay } from "@/components/GrainOverlay";
import { toPersianDigits } from "@/lib/format";
import {
  formatVisitDateFa,
  getNextThreeVisitDateKeys,
  getVisitWeekdayFa,
  storeConfig,
} from "@/lib/store-config";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  productTitle: string;
  colorwayName: string;
  size: number;
  variantId: string;
  storeStockQty: number;
  onReserved: () => void;
};

type ReservationReceipt = {
  reservationId: string;
  holdCode: string;
  productTitle: string;
  colorwayName: string;
  size: number;
  preferredDate: string;
  storeAddress: string;
  expiresHours: number;
};

const IRAN_MOBILE = /^09\d{9}$/;

const DAY_PREFIX: Record<number, string> = {
  0: "امروز",
  1: "فردا",
  2: "پس‌فردا",
};

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 380,
  damping: 32,
};

export function ReserveModal({
  isOpen,
  onClose,
  productTitle,
  colorwayName,
  size,
  variantId,
  storeStockQty,
  onReserved,
}: Props) {
  const prefersReducedMotion = useReducedMotion();

  // Recompute the three visit days on every render so a long-lived tab never
  // submits a stale date. An out-of-range selection falls back to today.
  const dateKeys = getNextThreeVisitDateKeys();
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [preferredDate, setPreferredDate] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ name?: string; phone?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<ReservationReceipt | null>(null);

  const activeDate =
    preferredDate && dateKeys.includes(preferredDate) ? preferredDate : (dateKeys[0] ?? "");

  const handleClose = useCallback(() => {
    if (submitting) return;
    setCustomerName("");
    setCustomerPhone("");
    setPreferredDate(null);
    setErrors({});
    setReceipt(null);
    onClose();
  }, [onClose, submitting]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleClose, isOpen]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting || receipt) return;

    const nextErrors: typeof errors = {};
    if (customerName.trim().length < 2) nextErrors.name = "نام و نام خانوادگی را وارد کنید.";
    if (!IRAN_MOBILE.test(customerPhone.trim())) {
      nextErrors.phone = "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          preferredDate: activeDate,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | ReservationReceipt
        | { error?: string }
        | null;

      if (response.status === 409) {
        setErrors({
          form:
            data && "error" in data ? data.error : "این سایز در فروشگاه حضوری ناموجود است.",
        });
        return;
      }
      if (!response.ok) {
        setErrors({ form: data && "error" in data ? data.error : "ثبت رزرو ناموفق بود." });
        return;
      }

      setReceipt(data as ReservationReceipt);
      onReserved();
    } catch {
      setErrors({ form: "خطا در ارتباط با سرور. دوباره تلاش کنید." });
    } finally {
      setSubmitting(false);
    }
  }

  const canReserve = storeStockQty > 0;

  return (
    <AnimatePresence>
      {isOpen ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center px-4 py-6"
          role="dialog"
          aria-modal="true"
          aria-label="رزرو برای پرو حضوری"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
            onClick={handleClose}
            aria-hidden="true"
            className="fixed inset-0 bg-ink/25 backdrop-blur-xs"
          />

          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.985 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
            transition={prefersReducedMotion ? { duration: 0 } : SPRING_TRANSITION}
            className="relative z-10 max-h-full w-full max-w-lg overflow-y-auto rounded-[10px] border border-sage-100 bg-canvas p-5 sm:p-6"
          >
            {/* Modal Title */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-sage-700">شعبه حضوری اصفهان</p>
                <h2 className="mt-0.5 text-lg font-extrabold text-ink">رزرو برای پرو حضوری</h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="بستن"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] text-ink-muted transition-colors hover:bg-sage-50 hover:text-ink"
              >
                <X className="h-4.5 w-4.5" strokeWidth={1.8} />
              </button>
            </div>

            {/* Selected Shoe Summary Strip (#E9F5DB/50 hairline strip) */}
            <div className="-mx-5 mt-4 flex flex-wrap items-center justify-between gap-2 border-y border-sage-100 bg-sage-50/50 px-5 py-3 text-xs sm:-mx-6 sm:px-6">
              <span className="font-semibold text-ink">{productTitle}</span>
              <span className="tabular-nums text-ink-muted">
                {colorwayName} · سایز {toPersianDigits(size)}
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {receipt ? (
                <motion.div
                  key="receipt"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                  transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
                  className="mt-5 space-y-5"
                >
                  {/* Calm Tonal Hold Code Receipt Header */}
                  <div className="relative overflow-hidden rounded-[8px] border border-sage-100 bg-sage-50 p-4 text-center">
                    <GrainOverlay />
                    <div className="relative z-10">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-700">
                        <CheckCircle2 className="h-4 w-4" strokeWidth={1.9} />
                        رزرو با موفقیت ثبت شد
                      </span>
                      <p className="mt-3 text-[11px] text-ink-muted">کد نگه‌داشتن کالا</p>
                      <p
                        dir="ltr"
                        className="mt-1 font-mono text-2xl font-extrabold tracking-wider tabular-nums text-ink"
                      >
                        {receipt.holdCode}
                      </p>
                    </div>
                  </div>

                  <dl className="divide-y divide-sage-100 border-y border-sage-100 text-sm">
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-ink-muted">روز مراجعه</dt>
                      <dd className="font-medium tabular-nums text-ink">
                        {formatVisitDateFa(receipt.preferredDate)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-ink-muted">مهلت نگه‌داشتن</dt>
                      <dd className="inline-flex items-center gap-1.5 font-medium tabular-nums text-ink">
                        <Clock className="h-3.5 w-3.5 text-sage-700" strokeWidth={1.8} />
                        {toPersianDigits(receipt.expiresHours)} ساعت
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-4 py-3">
                      <dt className="shrink-0 text-ink-muted">نشانی شعبه</dt>
                      <dd className="inline-flex items-start gap-1.5 text-end leading-6 text-ink">
                        <MapPin className="mt-1 h-3.5 w-3.5 shrink-0 text-sage-700" strokeWidth={1.8} />
                        <span>{receipt.storeAddress}</span>
                      </dd>
                    </div>
                  </dl>

                  <p className="text-xs leading-6 text-ink-muted">
                    این جفت تا {toPersianDigits(receipt.expiresHours)} ساعت بدون نیاز به
                    پیش‌پرداخت در شعبه {storeConfig.city} برای شما نگه داشته می‌شود. هنگام مراجعه
                    کد رزرو را به همکاران فروشگاه نشان دهید.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href="/stores"
                      onClick={handleClose}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[22px] bg-sage-700 px-5 text-[15px] font-semibold text-canvas transition-colors hover:bg-[#4C5A38]"
                    >
                      <span>مشاهده فروشگاه و مسیریابی</span>
                      <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
                    </Link>
                    <button
                      type="button"
                      onClick={handleClose}
                      className="inline-flex min-h-11 items-center justify-center rounded-[8px] border border-sage-100 bg-canvas px-4 text-sm font-medium text-ink transition-colors hover:border-sage-400"
                    >
                      بستن
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  onSubmit={handleSubmit}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                  transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.16 }}
                  className="mt-5 space-y-4"
                >
                  <p className="border-b border-sage-100 pb-3 text-xs leading-6 text-ink-muted">
                    {!canReserve ? (
                      "این سایز در فروشگاه حضوری موجود نیست. می‌توانید آن را آنلاین سفارش دهید یا سایز دیگری انتخاب کنید."
                    ) : (
                      <>
                        <span className="font-semibold tabular-nums text-sage-700">
                          {toPersianDigits(storeStockQty)} جفت
                        </span>{" "}
                        از این سایز در شعبه {storeConfig.city} موجود است و تا{" "}
                        {toPersianDigits(24)} ساعت برای شما نگه داشته می‌شود.
                      </>
                    )}
                  </p>

                  <div>
                    <label
                      htmlFor="reserve-name"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      نام و نام خانوادگی
                    </label>
                    <input
                      id="reserve-name"
                      value={customerName}
                      onChange={(event) => {
                        setCustomerName(event.target.value);
                        setErrors((prev) => ({ ...prev, name: undefined, form: undefined }));
                      }}
                      placeholder="مثلاً سارا محمدی"
                      autoComplete="name"
                      className="w-full rounded-[8px] border border-sage-100 bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-sage-700 focus:outline-none"
                    />
                    {errors.name ? (
                      <p className="mt-1.5 text-xs text-[#9B2C2C]">{errors.name}</p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="reserve-phone"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      شماره موبایل
                    </label>
                    <input
                      id="reserve-phone"
                      value={customerPhone}
                      onChange={(event) => {
                        setCustomerPhone(event.target.value);
                        setErrors((prev) => ({ ...prev, phone: undefined, form: undefined }));
                      }}
                      inputMode="tel"
                      dir="ltr"
                      placeholder="09123456789"
                      autoComplete="tel"
                      className="w-full rounded-[8px] border border-sage-100 bg-canvas px-3.5 py-2.5 text-sm tabular-nums text-ink placeholder:text-ink-muted/60 focus:border-sage-700 focus:outline-none"
                    />
                    {errors.phone ? (
                      <p className="mt-1.5 text-xs text-[#9B2C2C]">{errors.phone}</p>
                    ) : null}
                  </div>

                  <fieldset>
                    <legend className="mb-2.5 block text-sm font-medium text-ink">
                      انتخاب روز مراجعه
                    </legend>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {dateKeys.map((dateKey, index) => {
                        const selected = activeDate === dateKey;
                        return (
                          <label
                            key={dateKey}
                            className={`relative flex cursor-pointer flex-col overflow-hidden rounded-[8px] border px-3 py-2.5 text-xs transition-colors ${
                              selected
                                ? "border-sage-700 text-canvas"
                                : "border-sage-100 bg-canvas text-ink hover:border-sage-400"
                            }`}
                          >
                            <input
                              type="radio"
                              name="preferredDate"
                              value={dateKey}
                              checked={selected}
                              onChange={() => {
                                setPreferredDate(dateKey);
                                setErrors((prev) => ({ ...prev, form: undefined }));
                              }}
                              className="sr-only"
                            />
                            {selected ? (
                              <motion.span
                                layoutId="reserve-visit-day"
                                transition={
                                  prefersReducedMotion ? { duration: 0 } : SPRING_TRANSITION
                                }
                                className="absolute inset-0 bg-sage-700"
                              />
                            ) : null}
                            <span className="relative z-10 font-semibold">
                              {DAY_PREFIX[index] ?? getVisitWeekdayFa(dateKey)}
                            </span>
                            <span
                              className={`relative z-10 mt-1 tabular-nums ${
                                selected ? "text-canvas/90" : "text-ink-muted"
                              }`}
                            >
                              {formatVisitDateFa(dateKey)}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  {errors.form ? (
                    <p className="text-sm text-[#9B2C2C]">{errors.form}</p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={submitting || !canReserve}
                      className="inline-flex min-h-11 flex-1 items-center justify-center rounded-[22px] bg-sage-700 px-6 text-[15px] font-semibold text-canvas transition-colors hover:bg-[#4C5A38] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {submitting ? "در حال ثبت..." : "ثبت رزرو حضوری"}
                    </button>
                    <button
                      type="button"
                      onClick={handleClose}
                      disabled={submitting}
                      className="inline-flex min-h-11 items-center justify-center rounded-[8px] border border-sage-100 bg-canvas px-4 text-sm font-medium text-ink transition-colors hover:border-sage-400 disabled:opacity-50"
                    >
                      انصراف
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
