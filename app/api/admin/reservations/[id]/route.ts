import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { isAdminReservationStatus } from "@/lib/admin-types";
import { prisma } from "@/lib/prisma";

type RouteParams = {
  params: Promise<{ id: string }>;
};

type ReservationPatchBody = {
  status?: unknown;
};

function unauthorized() {
  return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 401 });
}

export async function PATCH(request: Request, { params }: RouteParams) {
  if (!(await isAdminAuthenticated(request))) {
    return unauthorized();
  }

  const { id } = await params;

  let body: ReservationPatchBody;
  try {
    const parsed: unknown = await request.json();
    body =
      parsed && typeof parsed === "object"
        ? (parsed as ReservationPatchBody)
        : ({} as ReservationPatchBody);
  } catch {
    return NextResponse.json({ error: "بدنهٔ درخواست نامعتبر است." }, { status: 400 });
  }

  if (!isAdminReservationStatus(body.status)) {
    return NextResponse.json(
      { error: "وضعیت رزرو نامعتبر است." },
      { status: 400 },
    );
  }

  const nextStatus = body.status;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.storeReservation.findUnique({
        where: { id },
        select: { id: true, status: true, variantId: true },
      });

      if (!existing) {
        return { notFound: true } as const;
      }

      const releasesHeldPair =
        (existing.status === "PENDING" || existing.status === "CONFIRMED") &&
        nextStatus === "CANCELLED";

      if (releasesHeldPair) {
        await tx.variant.update({
          where: { id: existing.variantId },
          data: { storeStockQty: { increment: 1 } },
        });
      }

      const reservation = await tx.storeReservation.update({
        where: { id },
        data: { status: nextStatus },
        include: {
          variant: {
            select: {
              id: true,
              sku: true,
              size: true,
              storeStockQty: true,
              product: { select: { title: true, skuCode: true } },
              colorway: { select: { name: true } },
            },
          },
        },
      });

      return { reservation } as const;
    });

    if ("notFound" in result) {
      return NextResponse.json({ error: "رزرو یافت نشد." }, { status: 404 });
    }

    return NextResponse.json(result.reservation);
  } catch (error) {
    console.error("[PATCH /api/admin/reservations/[id]]", error);
    return NextResponse.json(
      { error: "به‌روزرسانی رزرو ناموفق بود." },
      { status: 500 },
    );
  }
}
