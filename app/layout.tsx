import type { Metadata, Viewport } from "next";
import { Vazirmatn } from "next/font/google";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import "./globals.css";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  display: "swap",
  variable: "--font-vazirmatn",
});

export const metadata: Metadata = {
  title: {
    default: "کیف و کفش تبریز | فروشگاه کیف و کفش چرم در اصفهان",
    template: "%s | کیف و کفش تبریز",
  },
  description:
    "کیف و کفش تبریز، فروشگاه کیف و کفش چرم مردانه، زنانه و بچگانه در اصفهان؛ کتونی، اسپورت، مجلسی، بوت و صندل با ارسال سراسری.",
  applicationName: "کیف و کفش تبریز",
  keywords: [
    "کیف و کفش تبریز",
    "کفش تبریز",
    "کیف چرم",
    "کفش اصفهان",
    "کتونی",
    "کفش چرم",
    "خرید کفش",
  ],
  openGraph: {
    title: "کیف و کفش تبریز | فروشگاه کیف و کفش چرم در اصفهان",
    description: "کیف و کفش مردانه، زنانه و بچگانه با ارسال سراسری از اصفهان.",
    locale: "fa_IR",
    type: "website",
    siteName: "کیف و کفش تبریز",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#FAFBF8",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body className="flex min-h-screen flex-col bg-canvas font-sans text-ink antialiased">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <CartDrawer />
      </body>
    </html>
  );
}
