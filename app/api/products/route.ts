import type { NextRequest } from "next/server";
import { parseProductSearchParams, searchProducts } from "@/lib/product-search";

export async function GET(request: NextRequest) {
  try {
    const params = parseProductSearchParams(request.nextUrl.searchParams);
    const result = await searchProducts(params);

    return Response.json(result, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[GET /api/products] Search failed:", error);
    return Response.json(
      { error: "خطا در جستجوی محصولات." },
      { status: 500 },
    );
  }
}
