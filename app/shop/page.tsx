import { Suspense } from "react";
import type { Metadata } from "next";
import { ShopCatalogClient } from "@/components/ShopCatalogClient";
import { parseProductSearchParams, searchProducts } from "@/lib/product-search";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "کلکسیون محصولات",
  description:
    "جستجو و فیلتر انواع کیف و کفش مردانه، زنانه و بچگانه چرم طبیعی، کتونی، اسپورت، مجلسی، بوت و صندل در کیف و کفش تبریز.",
};

function toNormalizedQueryString(
  raw: Record<string, string | string[] | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first && first.trim()) {
      params.set(key, first.trim());
    }
  }
  return params.toString();
}

export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  const resolvedSearchParams = await searchParams;
  const parsed = parseProductSearchParams(resolvedSearchParams);
  const initialData = await searchProducts(parsed);
  const initialQueryString = toNormalizedQueryString(resolvedSearchParams);

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="h-10 w-48 animate-pulse rounded bg-sage-50" />
          <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[4/5] animate-pulse rounded-[10px] bg-sage-50/60"
              />
            ))}
          </div>
        </div>
      }
    >
      <ShopCatalogClient
        initialData={initialData}
        initialQueryString={initialQueryString}
      />
    </Suspense>
  );
}
