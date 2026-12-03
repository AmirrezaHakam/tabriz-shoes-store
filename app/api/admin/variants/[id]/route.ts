import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  isMeilisearchEnabled,
  isMeilisearchUnavailableError,
  updateProductSearchDocument,
} from "@/lib/meilisearch";
import { prisma } from "@/lib/prisma";

type RouteParams = {
  params: Promise<{ id: string }>;
};

type VariantPatchBody = {
  stockQty?: unknown;
  storeStockQty?: unknown;
};

type VariantUpdates = {
  stockQty?: number;
  storeStockQty?: number;
};

function unauthorized() {
  return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 401 });
}

export async function PATCH(request: Request, { params }: RouteParams) {
  if (!(await isAdminAuthenticated(request))) {
    return unauthorized();
  }

  const { id } = await params;

  let body: VariantPatchBody;
  try {
    const parsed: unknown = await request.json();
    body =
      parsed && typeof parsed === "object"
        ? (parsed as VariantPatchBody)
        : ({} as VariantPatchBody);
  } catch {
    return NextResponse.json({ error: "بدنهٔ درخواست نامعتبر است." }, { status: 400 });
  }

  const updates: VariantUpdates = {};
  for (const key of ["stockQty", "storeStockQty"] as const) {
    const value = body[key];
    if (value === undefined) continue;

    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
      return NextResponse.json(
        { error: "موجودی باید عدد صحیح و غیرمنفی باشد." },
        { status: 400 },
      );
    }

    updates[key] = value;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "حداقل یکی از موجودی‌ها باید ارسال شود." },
      { status: 400 },
    );
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.variant.findUnique({
        where: { id },
        select: { id: true, productId: true },
      });

      if (!existing) {
        return { notFound: true } as const;
      }

      const variant = await tx.variant.update({
        where: { id },
        data: updates,
        select: {
          id: true,
          productId: true,
          colorwayId: true,
          sku: true,
          size: true,
          stockQty: true,
          storeStockQty: true,
          colorway: { select: { name: true, hexCode: true } },
        },
      });

      const stock = await tx.variant.aggregate({
        where: { productId: existing.productId },
        _max: { stockQty: true },
      });

      const product = await tx.product.update({
        where: { id: existing.productId },
        data: { inStock: (stock._max.stockQty ?? 0) > 0 },
        select: {
          id: true,
          title: true,
          skuCode: true,
          audience: true,
          category: true,
          inStock: true,
        },
      });

      return { variant, product } as const;
    });

    if ("notFound" in result) {
      return NextResponse.json({ error: "واریانت یافت نشد." }, { status: 404 });
    }

    let searchSynced = false;
    if (isMeilisearchEnabled()) {
      try {
        const searchProduct = await prisma.product.findUnique({
          where: { id: result.product.id },
          include: { colorways: true, variants: true },
        });

        if (searchProduct) {
          await updateProductSearchDocument(searchProduct);
          searchSynced = true;
        }
      } catch (error) {
        if (isMeilisearchUnavailableError(error)) {
          console.warn("[PATCH /api/admin/variants/[id]] Meilisearch is offline; sync skipped.");
        } else {
          console.warn("[PATCH /api/admin/variants/[id]] Meilisearch sync failed:", error);
        }
      }
    }

    return NextResponse.json({
      ...result.variant,
      product: result.product,
      searchSynced,
    });
  } catch (error) {
    console.error("[PATCH /api/admin/variants/[id]]", error);
    return NextResponse.json(
      { error: "به‌روزرسانی موجودی ناموفق بود." },
      { status: 500 },
    );
  }
}
