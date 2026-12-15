import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type OrderItemInput = { variantId: string; quantity: number };
type OrderBody = {
  customerName?: unknown;
  customerPhone?: unknown;
  deliveryMethod?: unknown;
  address?: unknown;
  postalCode?: unknown;
  note?: unknown;
  items?: unknown;
};

const IRAN_MOBILE = /^09\d{9}$/;

function badRequest(message: string, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status: 400 });
}

function parseItems(value: unknown): OrderItemInput[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const items: OrderItemInput[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") return null;
    const rec = raw as Record<string, unknown>;
    if (typeof rec.variantId !== "string" || !rec.variantId.trim()) return null;
    const qty = rec.quantity;
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty <= 0) return null;
    items.push({ variantId: rec.variantId.trim(), quantity: qty });
  }
  return items;
}

function makeTrackingCode() {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `TB-${year}-${rand}`;
}

export async function POST(request: Request) {
  let body: OrderBody;
  try {
    body = (await request.json()) as OrderBody;
  } catch {
    return badRequest("بدنهٔ درخواست نامعتبر است.");
  }

  const customerName = typeof body.customerName === "string" ? body.customerName.trim() : "";
  const customerPhone = typeof body.customerPhone === "string" ? body.customerPhone.trim() : "";
  const deliveryMethod = body.deliveryMethod;
  const address = typeof body.address === "string" ? body.address.trim() : "";
  const postalCode = typeof body.postalCode === "string" ? body.postalCode.trim() : "";
  const note = typeof body.note === "string" ? body.note.trim() : "";
  const items = parseItems(body.items);

  if (customerName.length < 2) return badRequest("نام مشتری الزامی است.");
  if (!IRAN_MOBILE.test(customerPhone)) {
    return badRequest("شماره موبایل معتبر نیست. قالب صحیح: 09123456789");
  }
  if (deliveryMethod !== "SHIPPING" && deliveryMethod !== "STORE_PICKUP") {
    return badRequest("روش تحویل نامعتبر است.");
  }
  if (deliveryMethod === "SHIPPING" && address.length < 5) {
    return badRequest("آدرس برای ارسال پستی الزامی است.");
  }
  if (!items) return badRequest("سبد خرید نامعتبر است.");

  const variantIds = [...new Set(items.map((i) => i.variantId))];

  try {
    const result = await prisma.$transaction(async (tx) => {
      const variants = await tx.variant.findMany({
        where: { id: { in: variantIds } },
        include: { product: { select: { id: true, title: true, priceIrt: true } }, colorway: { select: { name: true } } },
      });

      const byId = new Map(variants.map((v) => [v.id, v]));
      const outOfStock: Array<{ variantId: string; requested: number; available: number }> = [];

      for (const item of items) {
        const variant = byId.get(item.variantId);
        if (!variant) {
          return { conflict: { error: "واریانت یافت نشد.", variantId: item.variantId } } as const;
        }
        if (variant.stockQty < item.quantity) {
          outOfStock.push({
            variantId: variant.id,
            requested: item.quantity,
            available: variant.stockQty,
          });
        }
      }

      if (outOfStock.length > 0) {
        return { conflict: { error: "موجودی برخی کالاها کافی نیست.", outOfStock } } as const;
      }

      // Product subtotal only: postal/courier shipping is tariff-based and is
      // settled with the customer after checkout, never as a fixed charge here.
      let totalIrt = 0;
      const orderItemsData = items.map((item) => {
        const variant = byId.get(item.variantId)!;
        const unitPriceIrt = variant.product.priceIrt;
        totalIrt += unitPriceIrt * item.quantity;
        return {
          variantId: variant.id,
          productTitle: variant.product.title,
          colorName: variant.colorway.name,
          size: variant.size,
          quantity: item.quantity,
          unitPriceIrt,
        };
      });

      let trackingCode = makeTrackingCode();
      for (let attempt = 0; attempt < 5; attempt++) {
        const exists = await tx.order.findUnique({ where: { orderNumber: trackingCode }, select: { id: true } });
        if (!exists) break;
        trackingCode = makeTrackingCode();
      }

      const order = await tx.order.create({
        data: {
          orderNumber: trackingCode,
          customerName,
          customerPhone,
          deliveryMethod,
          address: deliveryMethod === "SHIPPING" ? address : null,
          postalCode: postalCode || null,
          note: note || null,
          totalIrt,
          status: "PENDING",
          items: { create: orderItemsData },
        },
        select: { id: true, orderNumber: true, totalIrt: true, deliveryMethod: true, createdAt: true },
      });

      for (const item of items) {
        await tx.variant.update({
          where: { id: item.variantId },
          data: { stockQty: { decrement: item.quantity } },
        });
      }

      const affectedProductIds = [...new Set(variants.map((v) => v.productId))];
      for (const productId of affectedProductIds) {
        const remaining = await tx.variant.aggregate({
          where: { productId },
          _sum: { stockQty: true },
        });
        const inStock = (remaining._sum.stockQty ?? 0) > 0;
        await tx.product.update({ where: { id: productId }, data: { inStock } });
      }

      return { order } as const;
    });

    if ("conflict" in result) {
      return NextResponse.json(result.conflict, { status: 409 });
    }

    return NextResponse.json(
      {
        orderId: result.order.id,
        trackingCode: result.order.orderNumber,
        totalIrt: result.order.totalIrt,
        deliveryMethod: result.order.deliveryMethod,
        createdAt: result.order.createdAt.toISOString(),
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[POST /api/orders]", error);
    return NextResponse.json({ error: "ثبت سفارش ناموفق بود." }, { status: 500 });
  }
}
