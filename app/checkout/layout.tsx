import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "تکمیل خرید",
  description: "ثبت نهایی سفارش و انتخاب ارسال پستی یا تحویل حضوری در فروشگاه اصفهان.",
};

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
