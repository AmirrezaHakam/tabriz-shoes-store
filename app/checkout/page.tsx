"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { GrainOverlay } from "@/components/GrainOverlay";
import { ProductImage } from "@/components/ProductImage";
import { useCartHydration, useCartStore } from "@/lib/cart-store";
import { formatIrt, toPersianDigits } from "@/lib/format";
import { storeConfig, storePolicies } from "@/lib/store-config";

type DeliveryMethod = "SHIPPING" | "STORE_PICKUP";

type FormState = {
  customerName: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  address: string;
  postalCode: string;
  note: string;
};

type FormErrors = Partial<Record<keyof FormState, string>> & { form?: string };

type OrderSuccess = {
  orderId: string;
  trackingCode: string;
  totalIrt: number;
  deliveryMethod: string;
  createdAt: string;
};

const IRAN_MOBILE = /^09\d{9}$/;

export default function CheckoutPage() {
  const hydrated = useCartHydration();
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);

  const [form, setForm] = useState<FormState>({
    customerName: "",
    customerPhone: "",
    deliveryMethod: "SHIPPING",
    address: "",
    postalCode: "",
    note: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<OrderSuccess | null>(null);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.priceIrt * item.quantity, 0),
    [items],
  );

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  }

  function validate(): FormErrors {
    const next: FormErrors = {};
    if (form.customerName.trim().length < 2) {
      next.customerName = "نام و نام خانوادگی را وارد کنید.";
    }
    if (!IRAN_MOBILE.test(form.customerPhone.trim())) {
      next.customerPhone = "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.";
    }
    if (form.deliveryMethod === "SHIPPING" && form.address.trim().length < 5) {
      next.address = "آدرس ارسال را وارد کنید.";
    }
    return next;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    if (items.length === 0) {
      setErrors({ form: "سبد خرید شما خالی است." });
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: form.customerName.trim(),
          customerPhone: form.customerPhone.trim(),
          deliveryMethod: form.deliveryMethod,
          address: form.address.trim(),
          postalCode: form.postalCode.trim() || undefined,
          note: form.note.trim() || undefined,
          items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | (OrderSuccess & { error?: undefined })
        | { error?: string; outOfStock?: unknown }
        | null;

      if (!res.ok) {
        setErrors({ form: data?.error || "ثبت سفارش ناموفق بود." });
        return;
      }

      clearCart();
      setSuccess(data as OrderSuccess);
    } catch {
      setErrors({ form: "خطا در ارتباط با سرور." });
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="relative overflow-hidden rounded-[10px] border border-sage-100 bg-sage-50 p-6 sm:p-10">
          <GrainOverlay />
          <div className="relative z-10">
            <div className="flex items-center gap-3 border-b border-sage-100 pb-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[8px] bg-sage-700 text-canvas">
                <CheckCircle2 className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <div>
                <p className="text-xs font-medium text-sage-700">رسید ثبت سفارش</p>
                <h1 className="mt-0.5 text-xl font-extrabold text-ink sm:text-2xl">
                  سفارش شما با موفقیت ثبت شد
                </h1>
              </div>
            </div>

            <div className="mt-6 border-b border-sage-100 pb-6 text-center">
              <p className="text-xs text-ink-muted">کد پیگیری سفارش</p>
              <p
                dir="ltr"
                className="mt-2 font-mono text-2xl font-extrabold tracking-wider text-ink sm:text-3xl"
              >
                {success.trackingCode}
              </p>
            </div>

            <dl className="divide-y divide-sage-100 text-sm">
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="text-ink-muted">جمع کالاها</dt>
                <dd className="font-bold tabular-nums text-ink">{formatIrt(success.totalIrt)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="text-ink-muted">هزینه ارسال</dt>
                <dd className="text-end font-medium text-ink">
                  {success.deliveryMethod === "STORE_PICKUP"
                    ? "تحویل حضوری — بدون هزینه ارسال"
                    : storePolicies.shipping.cost}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="text-ink-muted">روش تحویل</dt>
                <dd className="font-medium text-ink">
                  {success.deliveryMethod === "STORE_PICKUP"
                    ? "تحویل حضوری در فروشگاه اصفهان"
                    : "ارسال پستی / پیک درون‌شهری"}
                </dd>
              </div>
            </dl>

            {success.deliveryMethod === "SHIPPING" ? (
              <p className="mt-4 text-xs leading-6 text-ink-muted">
                {storePolicies.shipping.note}
              </p>
            ) : null}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-sage-100 pt-6">
              <Link
                href="/shop"
                className="inline-flex min-h-11 items-center justify-center rounded-[22px] bg-sage-700 px-6 py-2.5 text-[15px] font-semibold text-canvas transition-colors hover:bg-[#4C5A38]"
              >
                بازگشت به فروشگاه
              </Link>
              <Link
                href="/stores"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-ink transition-colors hover:text-sage-700"
              >
                اطلاعات شعبه اصفهان
                <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="border-b border-sage-100 pb-6">
        <p className="text-xs font-medium text-sage-700">تکمیل سفارش</p>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          اطلاعات ارسال و ثبت نهایی
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          مشخصات تماس و شیوه تحویل مورد نظر را انتخاب کنید.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-12">
        {/* Form on RTL Start */}
        <form onSubmit={handleSubmit} className="min-w-0 space-y-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="customerName" className="mb-1.5 block text-sm font-medium text-ink">
                نام و نام خانوادگی
              </label>
              <input
                id="customerName"
                value={form.customerName}
                onChange={(e) => update("customerName", e.target.value)}
                placeholder="مثلاً علی رضایی"
                className="w-full rounded-[8px] border border-sage-100 bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-sage-700 focus:outline-none"
                autoComplete="name"
              />
              {errors.customerName ? (
                <p className="mt-1.5 text-xs text-[#9B2C2C]">{errors.customerName}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="customerPhone" className="mb-1.5 block text-sm font-medium text-ink">
                شماره موبایل
              </label>
              <input
                id="customerPhone"
                value={form.customerPhone}
                onChange={(e) => update("customerPhone", e.target.value)}
                inputMode="tel"
                dir="ltr"
                placeholder="09123456789"
                className="w-full rounded-[8px] border border-sage-100 bg-canvas px-3.5 py-2.5 text-sm tabular-nums text-ink placeholder:text-ink-muted/60 focus:border-sage-700 focus:outline-none"
                autoComplete="tel"
              />
              {errors.customerPhone ? (
                <p className="mt-1.5 text-xs text-[#9B2C2C]">{errors.customerPhone}</p>
              ) : null}
            </div>
          </div>

          <div className="border-t border-sage-100 pt-6">
            <fieldset>
              <legend className="mb-3 block text-sm font-semibold text-ink">روش تحویل سفارش</legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-[8px] border p-4 transition-colors ${
                  form.deliveryMethod === "SHIPPING"
                    ? "border-sage-700 bg-sage-50/60"
                    : "border-sage-100 bg-canvas hover:border-sage-400"
                }`}
              >
                <input
                  type="radio"
                  name="deliveryMethod"
                  checked={form.deliveryMethod === "SHIPPING"}
                  onChange={() => update("deliveryMethod", "SHIPPING")}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                    form.deliveryMethod === "SHIPPING"
                      ? "border-sage-700 bg-sage-700"
                      : "border-sage-200 bg-canvas"
                  }`}
                >
                  {form.deliveryMethod === "SHIPPING" ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-canvas" />
                  ) : null}
                </span>
                <div>
                  <span className="block text-sm font-semibold text-ink">
                    ارسال پستی به سراسر کشور
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-ink-muted">
                    پست به سراسر ایران یا پیک درون‌شهری اصفهان پس از هماهنگی
                  </span>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-[8px] border p-4 transition-colors ${
                  form.deliveryMethod === "STORE_PICKUP"
                    ? "border-sage-700 bg-sage-50/60"
                    : "border-sage-100 bg-canvas hover:border-sage-400"
                }`}
              >
                <input
                  type="radio"
                  name="deliveryMethod"
                  checked={form.deliveryMethod === "STORE_PICKUP"}
                  onChange={() => update("deliveryMethod", "STORE_PICKUP")}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                    form.deliveryMethod === "STORE_PICKUP"
                      ? "border-sage-700 bg-sage-700"
                      : "border-sage-200 bg-canvas"
                  }`}
                >
                  {form.deliveryMethod === "STORE_PICKUP" ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-canvas" />
                  ) : null}
                </span>
                <div>
                  <span className="block text-sm font-semibold text-ink">
                    تحویل حضوری در فروشگاه اصفهان
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-ink-muted">
                    آماده‌سازی برای تحویل و پرو در شعبه {storeConfig.address.district}
                  </span>
                </div>
              </label>
              </div>
            </fieldset>
          </div>

          {form.deliveryMethod === "SHIPPING" ? (
            <div className="space-y-5">
              <div>
                <label htmlFor="address" className="mb-1.5 block text-sm font-medium text-ink">
                  نشانی کامل پستی
                </label>
                <textarea
                  id="address"
                  value={form.address}
                  onChange={(e) => update("address", e.target.value)}
                  rows={3}
                  placeholder="استان، شهر، خیابان، کوچه، پلاک و واحد"
                  className="w-full rounded-[8px] border border-sage-100 bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-sage-700 focus:outline-none"
                  autoComplete="street-address"
                />
                {errors.address ? (
                  <p className="mt-1.5 text-xs text-[#9B2C2C]">{errors.address}</p>
                ) : null}
              </div>

              <div className="sm:max-w-xs">
                <label htmlFor="postalCode" className="mb-1.5 block text-sm font-medium text-ink">
                  کد پستی (اختیاری)
                </label>
                <input
                  id="postalCode"
                  value={form.postalCode}
                  onChange={(e) => update("postalCode", e.target.value)}
                  dir="ltr"
                  inputMode="numeric"
                  className="w-full rounded-[8px] border border-sage-100 bg-canvas px-3.5 py-2.5 text-sm tabular-nums text-ink focus:border-sage-700 focus:outline-none"
                  autoComplete="postal-code"
                />
              </div>
            </div>
          ) : (
            <div className="border-y border-sage-100 py-3.5 text-sm leading-7 text-ink-muted">
              <p className="font-medium text-ink">نشانی تحویل حضوری:</p>
              <p>{storeConfig.address.line}</p>
            </div>
          )}

          <div>
            <label htmlFor="note" className="mb-1.5 block text-sm font-medium text-ink">
              یادداشت سفارش (اختیاری)
            </label>
            <textarea
              id="note"
              value={form.note}
              onChange={(e) => update("note", e.target.value)}
              rows={2}
              placeholder="نکته خاصی درباره زمان تحویل یا بسته‌بندی دارید بنویسید..."
              className="w-full rounded-[8px] border border-sage-100 bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-sage-700 focus:outline-none"
            />
          </div>

          {errors.form ? <p className="text-sm text-[#9B2C2C]">{errors.form}</p> : null}

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting || !hydrated || items.length === 0}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-[22px] bg-sage-700 px-8 py-3 text-[15px] font-semibold text-canvas transition-colors hover:bg-[#4C5A38] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
            >
              {submitting ? "در حال ثبت سفارش..." : "ثبت نهایی سفارش"}
            </button>
            <p className="mt-3 text-xs leading-6 text-ink-muted">
              برای هماهنگی سفارش یا تعویض سایز در تلگرام پیام دهید:{" "}
              <a
                href={storeConfig.telegramUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-sage-700 underline-offset-4 hover:text-[#5E6E46] hover:underline"
              >
                {storeConfig.telegramHandle}
              </a>
            </p>
          </div>
        </form>

        {/* Sticky #E9F5DB Tonal Summary Panel on RTL End */}
        <aside className="relative min-w-0 overflow-hidden rounded-[10px] border border-sage-100 bg-sage-50 p-5 sm:p-6 lg:sticky lg:top-24">
          <GrainOverlay />
          <div className="relative z-10">
            <div className="flex items-baseline justify-between border-b border-sage-100 pb-3">
              <h2 className="text-base font-bold text-ink">خلاصه سفارش</h2>
              {hydrated && items.length > 0 ? (
                <span className="text-xs tabular-nums text-ink-muted">
                  {toPersianDigits(items.reduce((sum, item) => sum + item.quantity, 0))} جفت
                </span>
              ) : null}
            </div>

            {!hydrated ? (
              <div className="mt-4 space-y-3">
                <div className="h-14 animate-pulse rounded-[8px] bg-canvas/60" />
                <div className="h-14 animate-pulse rounded-[8px] bg-canvas/60" />
              </div>
            ) : items.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-ink-muted">سبد خرید شما خالی است.</p>
                <Link
                  href="/shop"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-sage-700 hover:text-[#5E6E46]"
                >
                  بازگشت به کلکسیون
                  <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
                </Link>
              </div>
            ) : (
              <>
                <ul className="mt-2 divide-y divide-sage-100">
                  {items.map((item) => (
                    <li key={item.variantId} className="flex items-start gap-3 py-3.5">
                      <div className="h-14 w-12 shrink-0 overflow-hidden rounded-[6px] bg-canvas/70 p-0.5">
                        <ProductImage
                          src={item.imageUrl}
                          alt={item.title}
                          hexCode={item.colorwayHex}
                          bare
                          className="h-full w-full !aspect-auto rounded-none"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-xs font-semibold text-ink">{item.title}</p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          {item.colorwayName} · سایز {toPersianDigits(item.size)} ·{" "}
                          {toPersianDigits(item.quantity)} عدد
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-ink">
                        {formatIrt(item.priceIrt * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-2 space-y-2.5 border-t border-sage-100 pt-4 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-ink-muted">روش تحویل</span>
                    <span className="font-medium text-ink">
                      {form.deliveryMethod === "STORE_PICKUP"
                        ? "تحویل حضوری در اصفهان"
                        : "ارسال پستی / پیک درون‌شهری"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-ink-muted">هزینه ارسال</span>
                    <span className="font-medium text-ink">
                      {form.deliveryMethod === "STORE_PICKUP"
                        ? "بدون هزینه"
                        : storePolicies.shipping.cost}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-sage-100 pt-3">
                    <span className="font-medium text-ink-muted">جمع کالاها</span>
                    <span className="text-base font-extrabold tabular-nums text-ink">
                      {formatIrt(subtotal)}
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-6 text-ink-muted">
                  {form.deliveryMethod === "STORE_PICKUP"
                    ? "هزینه ارسال ندارد؛ تحویل و پرو در شعبه اصفهان انجام می‌شود."
                    : storePolicies.shipping.note}
                </p>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
