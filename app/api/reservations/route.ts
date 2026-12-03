import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getNextThreeVisitDateKeys, storeConfig } from "@/lib/store-config";

const IRAN_MOBILE = /^09\d{9}$/;
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

type ReservationBody = {
  variantId?: unknown;
  customerName?: unknown;
  customerPhone?: unknown;
  preferredDate?: unknown;
};

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

/** Tehran-local midnight for a `YYYY-MM-DD` key (UTC+03:30). */
function toTehranMidnight(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00+03:30`);
}

export async function POST(request: Request) {
  let body: ReservationBody;
  try {
    body = (await request.json()) as ReservationBody;
  } catch {
    return badRequest("بدنهٔ درخواست نامعتبر است.");
  }

  const variantId = typeof body.variantId === "string" ? body.variantId.trim() : "";
  const customerName = typeof body.customerName === "string" ? body.customerName.trim() : "";
  const customerPhone = typeof body.customerPhone === "string" ? body.customerPhone.trim() : "";
  const preferredDate = typeof body.preferredDate === "string" ? body.preferredDate.trim() : "";

  if (!variantId) return badRequest("شناسهٔ سایز نامعتبر است.");
  if (customerName.length < 2) return badRequest("نام مشتری باید حداقل ۲ کاراکتر باشد.");
  if (!IRAN_MOBILE.test(customerPhone)) {
    return badRequest("شماره موبایل معتبر نیست. قالب صحیح: 09123456789");
  }
  if (!DATE_KEY.test(preferredDate)) {
    return badRequest("تاریخ مراجعه باید در قالب YYYY-MM-DD باشد.");
  }
  if (!getNextThreeVisitDateKeys().includes(preferredDate)) {
    return badRequest("تاریخ مراجعه فقط می‌تواند یکی از سه روز آینده باشد.");
  }
  if (Number.isNaN(toTehranMidnight(preferredDate).getTime())) {
    return badRequest("تاریخ مراجعه نامعتبر است.");
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const variant = await tx.variant.findUnique({
        where: { id: variantId },
        include: {
          product: { select: { title: true } },
          colorway: { select: { name: true } },
        },
      });

      if (!variant) {
        return { notFound: true } as const;
      }

      if (variant.storeStockQty < 1) {
        return {
          conflict: {
            error: "این سایز در فروشگاه حضوری اصفهان ناموجود است.",
            storeStockQty: variant.storeStockQty,
          },
        } as const;
      }

      const reservation = await tx.storeReservation.create({
        data: {
          variantId: variant.id,
          customerName,
          customerPhone,
          preferredDate: toTehranMidnight(preferredDate),
          status: "PENDING",
        },
        select: { id: true, preferredDate: true },
      });

      await tx.variant.update({
        where: { id: variant.id },
        data: { storeStockQty: { decrement: 1 } },
      });

      return {
        reservation: {
          reservationId: reservation.id,
          holdCode: `RES-${reservation.id.replace(/[^a-zA-Z0-9]/g, "").slice(-4).toUpperCase().padStart(4, "0")}`,
          productTitle: variant.product.title,
          colorwayName: variant.colorway.name,
          size: variant.size,
          preferredDate,
          storeAddress: storeConfig.address.line,
          expiresHours: 24,
        },
      } as const;
    });

    if ("notFound" in result) {
      return NextResponse.json({ error: "سایز مورد نظر یافت نشد." }, { status: 404 });
    }
    if ("conflict" in result) {
      return NextResponse.json(result.conflict, { status: 409 });
    }

    return NextResponse.json(result.reservation, { status: 201 });
  } catch (error) {
    console.error("[POST /api/reservations]", error);
    return NextResponse.json({ error: "ثبت رزرو ناموفق بود." }, { status: 500 });
  }
}
