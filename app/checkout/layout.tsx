import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "تکمیل خرید",
  description: "ثبت نهایی سفارش، انتخاب ارسال پستی یا پیک اصفهان، و تحویل حضوری در فروشگاه.",
};

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
