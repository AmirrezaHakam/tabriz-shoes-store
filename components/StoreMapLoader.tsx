"use client";

import dynamic from "next/dynamic";

const StoreMap = dynamic(() => import("./StoreMap"), {
  ssr: false,
  loading: () => (
    <div
      className="h-72 w-full animate-pulse rounded-[10px] border border-sage-100 bg-sage-50/60 sm:h-96"
      aria-label="در حال بارگذاری نقشه"
    />
  ),
});

export function StoreMapLoader() {
  return <StoreMap />;
}
